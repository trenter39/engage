import crypto from 'crypto';
import { Response } from 'express';
import { eq, count, and, sql, inArray, asc } from 'drizzle-orm';
import { db } from '../db/db';
import { workspaces, workspaceMembers, projects, tasks, users } from '../db/schema';
import { AuthRequest } from '../middleware/auth.middleware';
import { CLIENT_URL } from '../config/conf';
import {
    ok,
    created,
    badRequest,
    unauthorized,
    forbidden,
    notFound,
    internalServerError,
} from '../utils/httpResponses';
import { validateID, validateRequiredFields } from '../utils/fieldValidator';

type WorkspaceRole = 'owner' | 'admin' | 'member';

type WorkspaceAccessContext = {
    workspace: typeof workspaces.$inferSelect;
    role: WorkspaceRole | null;
    isMember: boolean;
    isAdminOrOwner: boolean;
    isOwner: boolean;
};

const ALLOWED_MEMBER_ROLES: WorkspaceRole[] = ['admin', 'member'];

const getWorkspaceAccessContext = async (workspaceId: number, userId: number): Promise<WorkspaceAccessContext | null> => {
    const workspaceResult = await db
        .select()
        .from(workspaces)
        .where(eq(workspaces.id, workspaceId));

    const workspace = workspaceResult[0];
    if (!workspace) {
        return null;
    }

    const membershipResult = await db
        .select({
            role: workspaceMembers.role,
        })
        .from(workspaceMembers)
        .where(
            and(
                eq(workspaceMembers.workspaceId, workspaceId),
                eq(workspaceMembers.userId, userId)
            )
        );

    const membershipRole = membershipResult[0]?.role as WorkspaceRole | undefined;
    const isOwner = workspace.ownerId === userId;
    const role: WorkspaceRole | null = isOwner ? 'owner' : membershipRole ?? null;
    const isMember = isOwner || !!membershipRole;
    const isAdminOrOwner = isOwner || membershipRole === 'admin' || membershipRole === 'owner';

    return {
        workspace,
        role,
        isMember,
        isAdminOrOwner,
        isOwner,
    };
};

export const createWorkspace = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const missingFields = validateRequiredFields(
            req.body || {},
            ['name']
        );
        if (missingFields) {
            badRequest(res, missingFields);
            return;
        }

        const { name, description } = req.body;
        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const inviteToken = crypto.randomBytes(16).toString('hex');

        const result = await db.transaction(async (tx) => {
            const newWorkspace = await tx.insert(workspaces).values({
                name,
                description,
                ownerId: userId,
                inviteToken,
            }).returning();

            const workspace = newWorkspace[0];

            await tx.insert(workspaceMembers).values({
                workspaceId: workspace.id,
                userId: userId,
                role: 'owner',
            });

            return workspace;
        });

        created(res, {
            message: 'Workspace created',
            workspace: result,
            inviteLink: `${CLIENT_URL}/join?invite=${encodeURIComponent(result.inviteToken)}`
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const getUserWorkspaces = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const userWorkspaces = await db
            .select({
                id: workspaces.id,
                name: workspaces.name,
                description: workspaces.description,
                ownerId: workspaces.ownerId,
                inviteToken: workspaces.inviteToken,
                createdAt: workspaces.createdAt,

                membersCount: sql<number>`(
                    select count(*)::int
                    from ${workspaceMembers}
                    where ${workspaceMembers.workspaceId} = ${workspaces.id}
                )`,

                projectsCount: sql<number>`(
                    select count(*)::int
                    from ${projects}
                    where ${projects.workspaceId} = ${workspaces.id}
                )`
            })
            .from(workspaceMembers)
            .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
            .where(eq(workspaceMembers.userId, userId));

        ok(res, userWorkspaces);
    } catch (error) {
        internalServerError(res, error);
    }
};

export const getWorkspace = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const workspaceId = validateID(req.params.id);
        if (!workspaceId) {
            badRequest(res, 'Invalid workspace ID');
            return;
        }

        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const accessContext = await getWorkspaceAccessContext(workspaceId, userId);
        if (!accessContext) {
            notFound(res, 'Workspace not found');
            return;
        }

        if (!accessContext.isMember) {
            forbidden(res, 'Access denied');
            return;
        }

        const [projectsCountResult, membersCountResult] = await Promise.all([
            db.select({ value: count() })
                .from(projects)
                .where(eq(projects.workspaceId, workspaceId)),

            db.select({ value: count() })
                .from(workspaceMembers)
                .where(eq(workspaceMembers.workspaceId, workspaceId))
        ]);

        const projectsCount = projectsCountResult[0].value;
        const membersCount = membersCountResult[0].value;

        ok(res, {
            workspace: {
                ...accessContext.workspace,
                projectsCount,
                membersCount
            }
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const getWorkspaceMembers = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const workspaceId = validateID(req.params.id);
        if (!workspaceId) {
            badRequest(res, 'Invalid workspace ID');
            return;
        }

        const userId = req.user?.id;
        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const accessContext = await getWorkspaceAccessContext(workspaceId, userId);
        if (!accessContext) {
            notFound(res, 'Workspace not found');
            return;
        }

        if (!accessContext.isMember) {
            forbidden(res, 'Access denied');
            return;
        }

        const isAssigneeView = req.query.view === 'assignee';

        if (isAssigneeView) {
            const members = await db
                .select({
                    id: users.id,
                    name: users.name,
                })
                .from(workspaceMembers)
                .innerJoin(users, eq(workspaceMembers.userId, users.id))
                .where(eq(workspaceMembers.workspaceId, workspaceId))
                .orderBy(asc(users.name));

            ok(res, {
                users: members,
            });
            return;
        }

        const members = await db
            .select({
                id: users.id,
                name: users.name,
                email: users.email,
                role: workspaceMembers.role,
                memberUserId: workspaceMembers.userId,
                joinedAt: workspaceMembers.joinedAt,
            })
            .from(workspaceMembers)
            .innerJoin(users, eq(workspaceMembers.userId, users.id))
            .where(eq(workspaceMembers.workspaceId, workspaceId))
            .orderBy(asc(users.name));

        ok(res, {
            count: members.length,
            users: members,
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const updateWorkspace = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const workspaceId = validateID(req.params.id);
        if (!workspaceId) {
            badRequest(res, 'Invalid workspace ID');
            return;
        }

        const { name, description } = req.body;
        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        if (typeof name === 'undefined' && typeof description === 'undefined') {
            badRequest(res, 'At least one field (name or description) is required');
            return;
        }

        const accessContext = await getWorkspaceAccessContext(workspaceId, userId);
        if (!accessContext) {
            notFound(res, 'Workspace not found');
            return;
        }

        if (!accessContext.isAdminOrOwner) {
            forbidden(res, 'Only workspace admins or owner can edit this workspace');
            return;
        }

        const updatedWorkspace = await db
            .update(workspaces)
            .set({
                ...(typeof name !== 'undefined' ? { name } : {}),
                ...(typeof description !== 'undefined' ? { description } : {}),
            })
            .where(eq(workspaces.id, workspaceId))
            .returning();

        ok(res, {
            message: 'Workspace updated',
            workspace: updatedWorkspace[0]
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const deleteWorkspace = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const workspaceId = validateID(req.params.id);
        if (!workspaceId) {
            badRequest(res, 'Invalid workspace ID');
            return;
        }

        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const workspaceResult = await db
            .select()
            .from(workspaces)
            .where(eq(workspaces.id, workspaceId));

        const workspace = workspaceResult[0];
        if (!workspace) {
            notFound(res, 'Workspace not found');
            return;
        }

        if (workspace.ownerId !== userId) {
            forbidden(res, 'Only owner can delete this workspace');
            return;
        }

        await db.transaction(async (tx) => {
            const workspaceProjectRows = await tx
                .select({ id: projects.id })
                .from(projects)
                .where(eq(projects.workspaceId, workspaceId));

            const workspaceProjectIds = workspaceProjectRows.map((project) => project.id);

            if (workspaceProjectIds.length > 0) {
                await tx.delete(tasks).where(inArray(tasks.projectId, workspaceProjectIds));
            }

            await tx.delete(projects).where(eq(projects.workspaceId, workspaceId));
            await tx.delete(workspaceMembers).where(eq(workspaceMembers.workspaceId, workspaceId));
            await tx.delete(workspaces).where(eq(workspaces.id, workspaceId));
        });

        ok(res, 'Workspace successfully deleted');
    } catch (error) {
        internalServerError(res, error);
    }
};

export const joinWorkspace = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const token = req.params.token as string;

        if (!token) {
            badRequest(res, 'Missing invitation token');
            return;
        }

        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const workspaceResult = await db
            .select()
            .from(workspaces)
            .where(eq(workspaces.inviteToken, token));

        const workspace = workspaceResult[0];
        if (!workspace) {
            notFound(res, 'Workspace not found or link is not available');
            return;
        }

        const existingMember = await db
            .select()
            .from(workspaceMembers)
            .where(
                and(
                    eq(workspaceMembers.workspaceId, workspace.id),
                    eq(workspaceMembers.userId, userId)
                )
            );

        if (existingMember.length > 0) {
            res.status(400).json({
                error: 'You are already a member of this workspace',
                workspaceId: workspace.id,
                workspaceName: workspace.name,
            });
            return;
        }

        await db.insert(workspaceMembers).values({
            workspaceId: workspace.id,
            userId: userId,
            role: 'member',
        });

        ok(res, {
            message: 'You successfully joined the workspace',
            workspaceId: workspace.id,
            workspaceName: workspace.name
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const getWorkspaceInvitePreview = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const token = req.params.token as string;

        if (!token) {
            badRequest(res, 'Missing invitation token');
            return;
        }

        const workspaceResult = await db
            .select({
                id: workspaces.id,
                name: workspaces.name,
            })
            .from(workspaces)
            .where(eq(workspaces.inviteToken, token));

        const workspace = workspaceResult[0];
        if (!workspace) {
            notFound(res, 'Workspace not found or link is not available');
            return;
        }

        const membersCountResult = await db
            .select({ value: count() })
            .from(workspaceMembers)
            .where(eq(workspaceMembers.workspaceId, workspace.id));

        ok(res, {
            workspace: {
                id: workspace.id,
                name: workspace.name,
                membersCount: membersCountResult[0]?.value ?? 0,
            }
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const leaveWorkspace = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const workspaceId = validateID(req.params.id);
        if (!workspaceId) {
            badRequest(res, 'Invalid workspace ID');
            return;
        }

        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const workspaceResult = await db
            .select()
            .from(workspaces)
            .where(eq(workspaces.id, workspaceId));

        const workspace = workspaceResult[0];
        if (!workspace) {
            notFound(res, 'Workspace not found');
            return;
        }

        if (workspace.ownerId === userId) {
            forbidden(res, 'Owner cannot leave the workspace. Delete it or grant access to another user');
            return;
        }

        const membershipResult = await db
            .select()
            .from(workspaceMembers)
            .where(
                and(
                    eq(workspaceMembers.workspaceId, workspaceId),
                    eq(workspaceMembers.userId, userId)
                )
            );

        if (membershipResult.length === 0) {
            badRequest(res, 'You are not a member of this workspace');
            return;
        }

        await db.delete(workspaceMembers)
            .where(
                and(
                    eq(workspaceMembers.workspaceId, workspaceId),
                    eq(workspaceMembers.userId, userId)
                )
            );

        ok(res, 'You successfully left the workspace');
    } catch (error) {
        internalServerError(res, error);
    }
};

export const updateWorkspaceMemberRole = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const workspaceId = validateID(req.params.id);
        const memberUserId = validateID(req.params.memberUserId);

        if (!workspaceId) {
            badRequest(res, 'Invalid workspace ID');
            return;
        }

        if (!memberUserId) {
            badRequest(res, 'Invalid member user ID');
            return;
        }

        const userId = req.user?.id;
        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const nextRole = req.body?.role as WorkspaceRole | undefined;
        if (!nextRole || !ALLOWED_MEMBER_ROLES.includes(nextRole)) {
            badRequest(res, 'Role must be either admin or member');
            return;
        }

        const accessContext = await getWorkspaceAccessContext(workspaceId, userId);
        if (!accessContext) {
            notFound(res, 'Workspace not found');
            return;
        }

        if (!accessContext.isOwner) {
            forbidden(res, 'Only owner can grant or revoke administrator role');
            return;
        }

        if (accessContext.workspace.ownerId === memberUserId) {
            forbidden(res, 'Owner role cannot be changed through this endpoint');
            return;
        }

        const membershipResult = await db
            .select({
                userId: workspaceMembers.userId,
                role: workspaceMembers.role,
            })
            .from(workspaceMembers)
            .where(
                and(
                    eq(workspaceMembers.workspaceId, workspaceId),
                    eq(workspaceMembers.userId, memberUserId)
                )
            );

        const membership = membershipResult[0];
        if (!membership) {
            notFound(res, 'Workspace member not found');
            return;
        }

        const updatedMembership = await db
            .update(workspaceMembers)
            .set({ role: nextRole })
            .where(
                and(
                    eq(workspaceMembers.workspaceId, workspaceId),
                    eq(workspaceMembers.userId, memberUserId)
                )
            )
            .returning({
                userId: workspaceMembers.userId,
                role: workspaceMembers.role,
            });

        ok(res, {
            message: 'Workspace member role updated',
            member: updatedMembership[0],
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const removeWorkspaceMember = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const workspaceId = validateID(req.params.id);
        const memberUserId = validateID(req.params.memberUserId);

        if (!workspaceId) {
            badRequest(res, 'Invalid workspace ID');
            return;
        }

        if (!memberUserId) {
            badRequest(res, 'Invalid member user ID');
            return;
        }

        const userId = req.user?.id;
        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const accessContext = await getWorkspaceAccessContext(workspaceId, userId);
        if (!accessContext) {
            notFound(res, 'Workspace not found');
            return;
        }

        if (!accessContext.isAdminOrOwner) {
            forbidden(res, 'Only workspace admins or owner can remove members');
            return;
        }

        if (accessContext.workspace.ownerId === memberUserId) {
            forbidden(res, 'Workspace owner cannot be removed');
            return;
        }

        if (userId === memberUserId) {
            badRequest(res, 'Use leave workspace endpoint to remove yourself');
            return;
        }

        const deletedMembers = await db
            .delete(workspaceMembers)
            .where(
                and(
                    eq(workspaceMembers.workspaceId, workspaceId),
                    eq(workspaceMembers.userId, memberUserId)
                )
            )
            .returning({
                userId: workspaceMembers.userId,
            });

        if (deletedMembers.length === 0) {
            notFound(res, 'Workspace member not found');
            return;
        }

        ok(res, {
            message: 'Workspace member removed',
            userId: deletedMembers[0].userId,
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const transferWorkspaceOwnership = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const workspaceId = validateID(req.params.id);
        if (!workspaceId) {
            badRequest(res, 'Invalid workspace ID');
            return;
        }

        const userId = req.user?.id;
        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const newOwnerUserId = validateID(req.body?.newOwnerUserId);
        if (!newOwnerUserId) {
            badRequest(res, 'Invalid new owner user ID');
            return;
        }

        const accessContext = await getWorkspaceAccessContext(workspaceId, userId);
        if (!accessContext) {
            notFound(res, 'Workspace not found');
            return;
        }

        if (!accessContext.isOwner) {
            forbidden(res, 'Only owner can transfer workspace ownership');
            return;
        }

        if (newOwnerUserId === userId) {
            badRequest(res, 'You already own this workspace');
            return;
        }

        const targetMemberResult = await db
            .select({ id: workspaceMembers.id })
            .from(workspaceMembers)
            .where(
                and(
                    eq(workspaceMembers.workspaceId, workspaceId),
                    eq(workspaceMembers.userId, newOwnerUserId)
                )
            );

        if (targetMemberResult.length === 0) {
            badRequest(res, 'New owner must be a workspace member before transfer');
            return;
        }

        await db.transaction(async (tx) => {
            await tx
                .update(workspaces)
                .set({ ownerId: newOwnerUserId })
                .where(eq(workspaces.id, workspaceId));

            await tx
                .insert(workspaceMembers)
                .values({
                    workspaceId,
                    userId,
                    role: 'admin',
                })
                .onConflictDoUpdate({
                    target: [workspaceMembers.workspaceId, workspaceMembers.userId],
                    set: {
                        role: 'admin',
                    },
                });

            await tx
                .insert(workspaceMembers)
                .values({
                    workspaceId,
                    userId: newOwnerUserId,
                    role: 'owner',
                })
                .onConflictDoUpdate({
                    target: [workspaceMembers.workspaceId, workspaceMembers.userId],
                    set: {
                        role: 'owner',
                    },
                });
        });

        ok(res, {
            message: 'Workspace ownership transferred',
            ownerId: newOwnerUserId,
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const getWorkspaceProjects = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const workspaceId = validateID(req.params.id);
        if (!workspaceId) {
            badRequest(res, 'Invalid workspace ID');
            return;
        }

        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const accessContext = await getWorkspaceAccessContext(workspaceId, userId);
        if (!accessContext) {
            notFound(res, 'Workspace not found');
            return;
        }

        if (!accessContext.isMember) {
            forbidden(res, 'Access denied');
            return;
        }

        const workspaceProjects = await db
            .select()
            .from(projects)
            .where(eq(projects.workspaceId, workspaceId));

        ok(res, workspaceProjects);
    } catch (error) {
        internalServerError(res, error);
    }
};

export const getWorkspaceProjectsStats = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const workspaceId = validateID(req.params.id);
        if (!workspaceId) {
            badRequest(res, 'Invalid workspace ID');
            return;
        }

        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const accessContext = await getWorkspaceAccessContext(workspaceId, userId);
        if (!accessContext) {
            notFound(res, 'Workspace not found');
            return;
        }

        if (!accessContext.isMember) {
            forbidden(res, 'Access denied');
            return;
        }

        const include = req.query.include;
        const shouldIncludeStats = include === 'stats';
        if (!shouldIncludeStats) {
            badRequest(res, 'Invalid include parameter');
            return;
        }

        const workspaceProjects = await db
            .select({
                id: projects.id,
                name: projects.name,
                workspaceId: projects.workspaceId,
                createdAt: projects.createdAt,

                todoCount: sql<number>`
                    count(${tasks.id}) filter (where lower(${tasks.status}) = 'todo')
                `,

                inProgressCount: sql<number>`
                    count(${tasks.id}) filter (where lower(${tasks.status}) = 'in_progress')
                `,

                doneCount: sql<number>`
                    count(${tasks.id}) filter (where lower(${tasks.status}) = 'done')
                `
            })
            .from(projects)
            .leftJoin(tasks, eq(projects.id, tasks.projectId))
            .where(eq(projects.workspaceId, workspaceId))
            .groupBy(projects.id);

        ok(res, workspaceProjects);
    } catch (error) {
        internalServerError(res, error);
    }
}