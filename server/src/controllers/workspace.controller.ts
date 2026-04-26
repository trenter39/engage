import crypto from 'crypto';
import { Response } from 'express';
import { eq, count, and, sql, inArray } from 'drizzle-orm';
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

                projectCount: sql<number>`(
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

        const workspaceResult = await db
            .select()
            .from(workspaces)
            .where(eq(workspaces.id, workspaceId));

        const workspace = workspaceResult[0];

        if (!workspace) {
            notFound(res, 'Workspace not found');
            return;
        }

        let isAuthorized = workspace.ownerId === userId;

        if (!isAuthorized) {
            const memberCheck = await db
                .select()
                .from(workspaceMembers)
                .where(
                    and(
                        eq(workspaceMembers.workspaceId, workspaceId),
                        eq(workspaceMembers.userId, userId)
                    )
                );

            if (memberCheck.length > 0) {
                isAuthorized = true;
            }
        }

        if (!isAuthorized) {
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
                ...workspace,
                projectsCount,
                membersCount
            }
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const getWorkspaceUsers = async (req: AuthRequest, res: Response): Promise<void> => {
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
            .select({
                id: workspaces.id,
                ownerId: workspaces.ownerId,
            })
            .from(workspaces)
            .where(eq(workspaces.id, workspaceId));

        const workspace = workspaceResult[0];
        if (!workspace) {
            notFound(res, 'Workspace not found');
            return;
        }

        let isAuthorized = workspace.ownerId === userId;

        if (!isAuthorized) {
            const memberCheck = await db
                .select({ id: workspaceMembers.id })
                .from(workspaceMembers)
                .where(
                    and(
                        eq(workspaceMembers.workspaceId, workspaceId),
                        eq(workspaceMembers.userId, userId)
                    )
                );

            if (memberCheck.length > 0) {
                isAuthorized = true;
            }
        }

        if (!isAuthorized) {
            forbidden(res, 'Access denied');
            return;
        }

        const members = await db
            .select({
                name: users.name,
                email: users.email,
                role: users.role,
                memberUserId: workspaceMembers.userId,
            })
            .from(workspaceMembers)
            .innerJoin(users, eq(workspaceMembers.userId, users.id))
            .where(eq(workspaceMembers.workspaceId, workspaceId));

        const workspaceUsers = members.map((member) => ({
            name: member.name,
            email: member.email,
            role: member.role,
            isOwner: member.memberUserId === workspace.ownerId,
        }));

        ok(res, {
            count: workspaceUsers.length,
            users: workspaceUsers,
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
            forbidden(res, 'Only owner can edit this workspace');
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
            badRequest(res, 'You are already a member of this workspace');
            return;
        }

        await db.insert(workspaceMembers).values({
            workspaceId: workspace.id,
            userId: userId,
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