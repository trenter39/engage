import crypto from 'crypto';
import { Response } from 'express';
import { eq, count, and, sql, inArray, asc } from 'drizzle-orm';
import { db } from '../db/db';
import {
    workspaces,
    workspaceMembers,
    projects,
    tasks,
    users,
    taskEvents,
    comments,
} from '../db/schema';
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
import {
    validateID,
    validateMaxLength,
    validateRequiredFields,
    validateString,
} from '../utils/fieldValidator';

type WorkspaceRole = 'owner' | 'admin' | 'member';
type MetricsGroupBy = 'day' | 'week' | 'month';

type WorkspaceAccessContext = {
    workspace: typeof workspaces.$inferSelect;
    role: WorkspaceRole | null;
    isMember: boolean;
    isAdminOrOwner: boolean;
    isOwner: boolean;
};

const ALLOWED_MEMBER_ROLES: WorkspaceRole[] = ['admin', 'member'];
const DEFAULT_METRICS_WINDOW_DAYS = 30;

const getQueryString = (value: unknown): string | null => {
    if (Array.isArray(value)) {
        return typeof value[0] === 'string' ? value[0] : null;
    }

    return typeof value === 'string' ? value : null;
};

const isDateOnlyInput = (value: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(value.trim());

const parseMetricsDate = (value: string): Date | null => {
    const normalized = value.trim();
    const datePart = normalized.slice(0, 10);
    const dateTimePattern =
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/i;

    if (!isDateOnlyInput(normalized) && !dateTimePattern.test(normalized)) {
        return null;
    }

    const calendarDate = new Date(`${datePart}T00:00:00.000Z`);
    if (
        Number.isNaN(calendarDate.getTime()) ||
        calendarDate.toISOString().slice(0, 10) !== datePart
    ) {
        return null;
    }

    const parsedDate = new Date(normalized);
    return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
};

const normalizeDateBoundary = (date: Date, boundary: 'start' | 'end'): Date => {
    const normalized = new Date(date);

    if (boundary === 'start') {
        normalized.setUTCHours(0, 0, 0, 0);
        return normalized;
    }

    normalized.setUTCHours(23, 59, 59, 999);
    return normalized;
};

const toNumber = (value: unknown): number => Number(value ?? 0);

const toMetricOneDecimal = (value: unknown): number => {
    const rounded = Math.round(toNumber(value) * 10) / 10;
    return Object.is(rounded, -0) ? 0 : rounded;
};

const toIsoBucket = (value: unknown): string => {
    if (value instanceof Date) {
        return value.toISOString();
    }

    return new Date(String(value)).toISOString();
};

const parseMetricsWindow = (
    req: AuthRequest
): { startDate: Date; endDate: Date; groupBy: MetricsGroupBy; error: null | string } => {
    const startRaw = getQueryString(req.query.start);
    const endRaw = getQueryString(req.query.end);
    const groupByRaw = getQueryString(req.query.groupBy);

    if (startRaw !== null && !startRaw.trim()) {
        return {
            startDate: new Date(),
            endDate: new Date(),
            groupBy: 'day',
            error: 'Invalid start date',
        };
    }

    if (endRaw !== null && !endRaw.trim()) {
        return {
            startDate: new Date(),
            endDate: new Date(),
            groupBy: 'day',
            error: 'Invalid end date',
        };
    }

    const groupBy: MetricsGroupBy =
        groupByRaw === 'week' ? 'week' : groupByRaw === 'month' ? 'month' : 'day';
    if (groupByRaw && groupByRaw !== 'day' && groupByRaw !== 'week' && groupByRaw !== 'month') {
        return {
            startDate: new Date(),
            endDate: new Date(),
            groupBy,
            error: 'groupBy must be either day, week, or month',
        };
    }

    const parsedEndDate = endRaw ? parseMetricsDate(endRaw) : new Date();
    if (!parsedEndDate) {
        return {
            startDate: new Date(),
            endDate: new Date(),
            groupBy,
            error: 'Invalid end date',
        };
    }

    const normalizedEndDate =
        endRaw && isDateOnlyInput(endRaw)
            ? normalizeDateBoundary(parsedEndDate, 'end')
            : parsedEndDate;

    const parsedStartDate = startRaw
        ? parseMetricsDate(startRaw)
        : new Date(normalizedEndDate.getTime() - DEFAULT_METRICS_WINDOW_DAYS * 24 * 60 * 60 * 1000);

    if (!parsedStartDate) {
        return {
            startDate: new Date(),
            endDate: normalizedEndDate,
            groupBy,
            error: 'Invalid start date',
        };
    }

    const startDate =
        startRaw && isDateOnlyInput(startRaw)
            ? normalizeDateBoundary(parsedStartDate, 'start')
            : parsedStartDate;

    if (startDate > normalizedEndDate) {
        return {
            startDate,
            endDate: normalizedEndDate,
            groupBy,
            error: 'start date must be before or equal to end date',
        };
    }

    return {
        startDate,
        endDate: normalizedEndDate,
        groupBy,
        error: null,
    };
};

const getWorkspaceAccessContext = async (
    workspaceId: number,
    userId: number
): Promise<WorkspaceAccessContext | null> => {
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
            and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId))
        );

    const membershipRole = membershipResult[0]?.role as WorkspaceRole | undefined;
    const isOwner = workspace.ownerId === userId;
    const role: WorkspaceRole | null = isOwner ? 'owner' : (membershipRole ?? null);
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
        const missingFields = validateRequiredFields(req.body || {}, ['name']);
        if (missingFields) {
            badRequest(res, missingFields);
            return;
        }

        const { name, description } = req.body;
        const nameError = validateMaxLength(name, 'name', 255);
        if (nameError) {
            badRequest(res, nameError);
            return;
        }

        if (description !== undefined && description !== null) {
            const descriptionTypeError = validateString(description, 'description');
            const descriptionLengthError = descriptionTypeError
                ? null
                : validateMaxLength(description, 'description', 255);
            const error = descriptionTypeError || descriptionLengthError;
            if (error) {
                badRequest(res, error);
                return;
            }
        }

        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const inviteToken = crypto.randomBytes(16).toString('hex');

        const result = await db.transaction(async (tx) => {
            const newWorkspace = await tx
                .insert(workspaces)
                .values({
                    name,
                    description,
                    ownerId: userId,
                    inviteToken,
                })
                .returning();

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
            inviteLink: `${CLIENT_URL}/join?invite=${encodeURIComponent(result.inviteToken)}`,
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
                )`,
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
            db
                .select({ value: count() })
                .from(projects)
                .where(eq(projects.workspaceId, workspaceId)),

            db
                .select({ value: count() })
                .from(workspaceMembers)
                .where(eq(workspaceMembers.workspaceId, workspaceId)),
        ]);

        const projectsCount = projectsCountResult[0].value;
        const membersCount = membersCountResult[0].value;

        ok(res, {
            workspace: {
                ...accessContext.workspace,
                projectsCount,
                membersCount,
            },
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
                    avatarColor: users.avatarColor,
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
                avatarColor: users.avatarColor,
                role: workspaceMembers.role,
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

        const { name, description } = req.body ?? {};
        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        if (typeof name === 'undefined' && typeof description === 'undefined') {
            badRequest(res, 'At least one field (name or description) is required');
            return;
        }

        if (name !== undefined) {
            const missingName = validateRequiredFields({ name }, ['name']);
            if (missingName) {
                badRequest(res, missingName);
                return;
            }

            const nameError = validateMaxLength(name, 'name', 255);
            if (nameError) {
                badRequest(res, nameError);
                return;
            }
        }

        if (description !== undefined && description !== null) {
            const descriptionTypeError = validateString(description, 'description');
            const descriptionLengthError = descriptionTypeError
                ? null
                : validateMaxLength(description, 'description', 255);
            const error = descriptionTypeError || descriptionLengthError;
            if (error) {
                badRequest(res, error);
                return;
            }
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
            workspace: updatedWorkspace[0],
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
            workspaceName: workspace.name,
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
            },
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
            forbidden(
                res,
                'Owner cannot leave the workspace. Delete it or grant access to another user'
            );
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

        await db
            .delete(workspaceMembers)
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

export const transferWorkspaceOwnership = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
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
                `,
            })
            .from(projects)
            .leftJoin(tasks, eq(projects.id, tasks.projectId))
            .where(eq(projects.workspaceId, workspaceId))
            .groupBy(projects.id);

        ok(res, workspaceProjects);
    } catch (error) {
        internalServerError(res, error);
    }
};

export const getWorkspaceMetrics = async (req: AuthRequest, res: Response): Promise<void> => {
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

        const { startDate, endDate, groupBy, error } = parseMetricsWindow(req);
        if (error) {
            badRequest(res, error);
            return;
        }

        const startDateParam = startDate.toISOString();
        const endDateParam = endDate.toISOString();

        const [
            summaryRows,
            createdSeriesRows,
            completedSeriesRows,
            cycleSeriesRows,
            projectBreakdownRows,
            userRows,
        ] = await Promise.all([
            db.execute(sql`
                select
                    (
                        select count(*)::int
                        from ${tasks}
                        where ${tasks.workspaceId} = ${workspaceId}
                          and ${tasks.createdAt} >= ${startDateParam}
                          and ${tasks.createdAt} <= ${endDateParam}
                    ) as "tasksCreated",
                    (
                        select count(*)::int
                        from ${tasks}
                        where ${tasks.workspaceId} = ${workspaceId}
                          and ${tasks.resolvedAt} is not null
                          and ${tasks.resolvedAt} >= ${startDateParam}
                          and ${tasks.resolvedAt} <= ${endDateParam}
                    ) as "tasksCompleted",
                    (
                        select count(*)::int
                        from ${tasks}
                        where ${tasks.workspaceId} = ${workspaceId}
                          and ${tasks.resolvedAt} is null
                    ) as "openTasks",
                    (
                        select count(*)::int
                        from ${tasks}
                        where ${tasks.workspaceId} = ${workspaceId}
                          and ${tasks.resolvedAt} is null
                          and ${tasks.dueDate} is not null
                          and ${tasks.dueDate} < now()
                    ) as "overdueTasks",
                    (
                        select coalesce(avg(extract(epoch from (${tasks.resolvedAt} - ${tasks.startedAt})) / 3600.0), 0)::float
                        from ${tasks}
                        where ${tasks.workspaceId} = ${workspaceId}
                          and ${tasks.resolvedAt} is not null
                          and ${tasks.resolvedAt} >= ${startDateParam}
                          and ${tasks.resolvedAt} <= ${endDateParam}
                    ) as "avgCycleHours",
                    (
                        select count(*)::int
                        from ${tasks}
                        where ${tasks.workspaceId} = ${workspaceId}
                          and ${tasks.resolvedAt} is not null
                          and ${tasks.startedAt} is not null
                          and ${tasks.resolvedAt} >= ${startDateParam}
                          and ${tasks.resolvedAt} <= ${endDateParam}
                    ) as "cycleTimeSampleCount",
                    (
                        select coalesce(avg(extract(epoch from (${tasks.resolvedAt} - ${tasks.createdAt})) / 3600.0), 0)::float
                        from ${tasks}
                        where ${tasks.workspaceId} = ${workspaceId}
                          and ${tasks.resolvedAt} is not null
                          and ${tasks.resolvedAt} >= ${startDateParam}
                          and ${tasks.resolvedAt} <= ${endDateParam}
                    ) as "avgLeadHours",
                    (
                        select count(*)::int
                        from ${tasks}
                        where ${tasks.workspaceId} = ${workspaceId}
                          and ${tasks.resolvedAt} is not null
                          and ${tasks.createdAt} is not null
                          and ${tasks.resolvedAt} >= ${startDateParam}
                          and ${tasks.resolvedAt} <= ${endDateParam}
                    ) as "leadTimeSampleCount",
                    (
                        select count(*)::int
                        from ${comments}
                        inner join ${tasks} on ${comments.taskId} = ${tasks.id}
                        where ${tasks.workspaceId} = ${workspaceId}
                          and ${comments.createdAt} >= ${startDateParam}
                          and ${comments.createdAt} <= ${endDateParam}
                    ) as "commentsCount",
                    (
                        select count(*)::int
                        from ${taskEvents}
                        inner join ${tasks} on ${taskEvents.taskId} = ${tasks.id}
                        where ${tasks.workspaceId} = ${workspaceId}
                          and ${taskEvents.createdAt} >= ${startDateParam}
                          and ${taskEvents.createdAt} <= ${endDateParam}
                    ) as "eventsCount"
            `),
            db.execute(sql`
                select
                    date_trunc(${groupBy}, ${tasks.createdAt}) as bucket,
                    count(*)::int as value
                from ${tasks}
                where ${tasks.workspaceId} = ${workspaceId}
                  and ${tasks.createdAt} >= ${startDateParam}
                  and ${tasks.createdAt} <= ${endDateParam}
                group by bucket
                order by bucket asc
            `),
            db.execute(sql`
                select
                    date_trunc(${groupBy}, ${tasks.resolvedAt}) as bucket,
                    count(*)::int as value
                from ${tasks}
                where ${tasks.workspaceId} = ${workspaceId}
                  and ${tasks.resolvedAt} is not null
                  and ${tasks.resolvedAt} >= ${startDateParam}
                  and ${tasks.resolvedAt} <= ${endDateParam}
                group by bucket
                order by bucket asc
            `),
            db.execute(sql`
                select
                    date_trunc(${groupBy}, ${tasks.resolvedAt}) as bucket,
                    coalesce(avg(extract(epoch from (${tasks.resolvedAt} - ${tasks.startedAt})) / 3600.0), 0)::float as value
                from ${tasks}
                where ${tasks.workspaceId} = ${workspaceId}
                  and ${tasks.resolvedAt} is not null
                  and ${tasks.resolvedAt} >= ${startDateParam}
                  and ${tasks.resolvedAt} <= ${endDateParam}
                group by bucket
                order by bucket asc
            `),
            db.execute(sql`
                select
                    ${projects.id} as "projectId",
                    ${projects.name} as "projectName",
                    count(${tasks.id}) filter (
                        where ${tasks.createdAt} >= ${startDateParam}
                          and ${tasks.createdAt} <= ${endDateParam}
                    )::int as "tasksCreated",
                    count(${tasks.id}) filter (
                        where ${tasks.resolvedAt} is not null
                          and ${tasks.resolvedAt} >= ${startDateParam}
                          and ${tasks.resolvedAt} <= ${endDateParam}
                    )::int as "tasksCompleted",
                    count(${tasks.id}) filter (
                        where ${tasks.resolvedAt} is not null
                          and ${tasks.startedAt} is not null
                          and ${tasks.resolvedAt} >= ${startDateParam}
                          and ${tasks.resolvedAt} <= ${endDateParam}
                    )::int as "cycleTimeSampleCount",
                    count(${tasks.id}) filter (
                        where ${tasks.resolvedAt} is not null
                          and ${tasks.createdAt} is not null
                          and ${tasks.resolvedAt} >= ${startDateParam}
                          and ${tasks.resolvedAt} <= ${endDateParam}
                    )::int as "leadTimeSampleCount",
                    count(${tasks.id}) filter (
                        where ${tasks.resolvedAt} is null
                    )::int as "openTasks",
                    count(${tasks.id}) filter (
                        where ${tasks.resolvedAt} is null
                          and ${tasks.dueDate} is not null
                          and ${tasks.dueDate} < now()
                    )::int as "overdueTasks",
                    coalesce(avg(extract(epoch from (${tasks.resolvedAt} - ${tasks.createdAt})) / 3600.0)
                        filter (
                            where ${tasks.resolvedAt} is not null
                              and ${tasks.resolvedAt} >= ${startDateParam}
                              and ${tasks.resolvedAt} <= ${endDateParam}
                        ), 0
                    )::float as "avgLeadHours",
                    coalesce(avg(extract(epoch from (${tasks.resolvedAt} - ${tasks.startedAt})) / 3600.0)
                        filter (
                            where ${tasks.resolvedAt} is not null
                                and ${tasks.startedAt} is not null
                                and ${tasks.resolvedAt} >= ${startDateParam}
                                and ${tasks.resolvedAt} <= ${endDateParam}
                        ), 0
                    )::float as "avgCycleHours",
                    (
                        select count(*)::int
                        from ${comments}
                        inner join ${tasks} as c_tasks on ${comments.taskId} = c_tasks.id
                        where c_tasks.project_id = ${projects.id}
                          and ${comments.createdAt} >= ${startDateParam}
                          and ${comments.createdAt} <= ${endDateParam}
                    ) as "commentsCount",
                    (
                        select count(*)::int
                        from ${taskEvents}
                        inner join ${tasks} as e_tasks on ${taskEvents.taskId} = e_tasks.id
                        where e_tasks.project_id = ${projects.id}
                          and ${taskEvents.createdAt} >= ${startDateParam}
                          and ${taskEvents.createdAt} <= ${endDateParam}
                    ) as "eventsCount"
                from ${projects}
                left join ${tasks} on ${tasks.projectId} = ${projects.id}
                where ${projects.workspaceId} = ${workspaceId}
                group by ${projects.id}, ${projects.name}
                order by ${projects.name} asc
            `),
            db.execute(sql`
                select
                    ${users.id} as "userId",
                    ${users.name} as "name",
                    ${users.avatarColor} as "avatarColor",
                    (
                        select count(*)::int
                        from ${tasks}
                        where ${tasks.workspaceId} = ${workspaceId}
                          and ${tasks.createdById} = ${users.id}
                          and ${tasks.createdAt} >= ${startDateParam}
                          and ${tasks.createdAt} <= ${endDateParam}
                    ) as "tasksCreated",
                    (
                        select count(*)::int
                        from ${tasks}
                        where ${tasks.workspaceId} = ${workspaceId}
                          and ${tasks.completedById} = ${users.id}
                          and ${tasks.resolvedAt} is not null
                          and ${tasks.resolvedAt} >= ${startDateParam}
                          and ${tasks.resolvedAt} <= ${endDateParam}
                    ) as "tasksCompleted",
                    (
                        select count(*)::int
                        from ${tasks}
                        where ${tasks.workspaceId} = ${workspaceId}
                          and ${tasks.completedById} = ${users.id}
                          and ${tasks.resolvedAt} is not null
                          and ${tasks.startedAt} is not null
                          and ${tasks.resolvedAt} >= ${startDateParam}
                          and ${tasks.resolvedAt} <= ${endDateParam}
                    ) as "cycleTimeSampleCount",
                    (
                        select count(*)::int
                        from ${tasks}
                        where ${tasks.workspaceId} = ${workspaceId}
                          and ${tasks.completedById} = ${users.id}
                          and ${tasks.resolvedAt} is not null
                          and ${tasks.createdAt} is not null
                          and ${tasks.resolvedAt} >= ${startDateParam}
                          and ${tasks.resolvedAt} <= ${endDateParam}
                    ) as "leadTimeSampleCount",
                    (
                        select coalesce(avg(extract(epoch from (${tasks.resolvedAt} - ${tasks.startedAt})) / 3600.0), 0)::float
                        from ${tasks}
                        where ${tasks.workspaceId} = ${workspaceId}
                          and ${tasks.completedById} = ${users.id}
                          and ${tasks.resolvedAt} is not null
                          and ${tasks.resolvedAt} >= ${startDateParam}
                          and ${tasks.resolvedAt} <= ${endDateParam}
                    ) as "avgCycleHours",
                    (
                        select greatest(
                            0::float,
                            coalesce(avg(extract(epoch from (${tasks.resolvedAt} - ${tasks.createdAt})) / 3600.0), 0)::float
                        )
                        from ${tasks}
                        where ${tasks.workspaceId} = ${workspaceId}
                            and ${tasks.completedById} = ${users.id}
                            and ${tasks.resolvedAt} is not null
                            and ${tasks.resolvedAt} >= ${startDateParam}
                            and ${tasks.resolvedAt} <= ${endDateParam}
                    ) as "avgLeadHours",
                    (
                        select count(*)::int
                        from ${comments}
                        inner join ${tasks} on ${comments.taskId} = ${tasks.id}
                        where ${tasks.workspaceId} = ${workspaceId}
                          and ${comments.userId} = ${users.id}
                          and ${comments.createdAt} >= ${startDateParam}
                          and ${comments.createdAt} <= ${endDateParam}
                    ) as "commentsCount",
                    (
                        select count(*)::int
                        from ${taskEvents}
                        inner join ${tasks} on ${taskEvents.taskId} = ${tasks.id}
                        where ${tasks.workspaceId} = ${workspaceId}
                          and ${taskEvents.actorId} = ${users.id}
                          and ${taskEvents.createdAt} >= ${startDateParam}
                          and ${taskEvents.createdAt} <= ${endDateParam}
                    ) as "eventsCount"
                from ${workspaceMembers}
                inner join ${users} on ${workspaceMembers.userId} = ${users.id}
                where ${workspaceMembers.workspaceId} = ${workspaceId}
                order by ${users.name} asc
            `),
        ]);

        const summary = summaryRows[0] as Record<string, unknown> | undefined;
        const responseSummary = {
            tasksCreated: toNumber(summary?.tasksCreated),
            tasksCompleted: toNumber(summary?.tasksCompleted),
            openTasks: toNumber(summary?.openTasks),
            overdueTasks: toNumber(summary?.overdueTasks),
            avgCycleHours: toMetricOneDecimal(summary?.avgCycleHours),
            avgLeadHours: toMetricOneDecimal(summary?.avgLeadHours),
            cycleTimeSampleCount: toNumber(summary?.cycleTimeSampleCount),
            leadTimeSampleCount: toNumber(summary?.leadTimeSampleCount),
            commentsCount: toNumber(summary?.commentsCount),
            eventsCount: toNumber(summary?.eventsCount),
        };

        ok(res, {
            window: {
                start: startDate.toISOString(),
                end: endDate.toISOString(),
                groupBy,
            },
            summary: responseSummary,
            timeseries: {
                created: createdSeriesRows.map((row: Record<string, unknown>) => ({
                    bucket: toIsoBucket(row.bucket),
                    value: toNumber(row.value),
                })),
                completed: completedSeriesRows.map((row: Record<string, unknown>) => ({
                    bucket: toIsoBucket(row.bucket),
                    value: toNumber(row.value),
                })),
                avgCycleHours: cycleSeriesRows.map((row: Record<string, unknown>) => ({
                    bucket: toIsoBucket(row.bucket),
                    value: toMetricOneDecimal(row.value),
                })),
            },
            projects: projectBreakdownRows.map((data: Record<string, unknown>) => {
                return {
                    projectId: toNumber(data.projectId),
                    projectName: String(data.projectName ?? ''),
                    tasksCreated: toNumber(data.tasksCreated),
                    tasksCompleted: toNumber(data.tasksCompleted),
                    openTasks: toNumber(data.openTasks),
                    overdueTasks: toNumber(data.overdueTasks),
                    avgLeadHours: toMetricOneDecimal(data.avgLeadHours),
                    avgCycleHours: toMetricOneDecimal(data.avgCycleHours),
                    cycleTimeSampleCount: toNumber(data.cycleTimeSampleCount),
                    leadTimeSampleCount: toNumber(data.leadTimeSampleCount),
                    commentsCount: toNumber(data.commentsCount),
                    eventsCount: toNumber(data.eventsCount),
                };
            }),
            users: userRows.map((data: Record<string, unknown>) => {
                return {
                    userId: toNumber(data.userId),
                    name: String(data.name ?? ''),
                    avatarColor: String(data.avatarColor ?? 'rose'),
                    tasksCreated: toNumber(data.tasksCreated),
                    tasksCompleted: toNumber(data.tasksCompleted),
                    avgCycleHours: toMetricOneDecimal(data.avgCycleHours),
                    avgLeadHours: toMetricOneDecimal(data.avgLeadHours),
                    cycleTimeSampleCount: toNumber(data.cycleTimeSampleCount),
                    leadTimeSampleCount: toNumber(data.leadTimeSampleCount),
                    commentsCount: toNumber(data.commentsCount),
                    eventsCount: toNumber(data.eventsCount),
                };
            }),
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

type WorkspaceTaskStatusFilter = 'open' | 'overdue';

const workspaceTaskSelectFields = {
    id: tasks.id,
    title: tasks.title,
    description: tasks.description,
    status: tasks.status,
    priority: tasks.priority,
    createdAt: tasks.createdAt,
    updatedAt: tasks.updatedAt,
    dueDate: tasks.dueDate,
    projectId: tasks.projectId,
    assigneeId: tasks.assigneeId,
    assigneeName: users.name,
    assigneeAvatarColor: users.avatarColor,
    startedAt: tasks.startedAt,
    resolvedAt: tasks.resolvedAt,
    completedById: tasks.completedById,
    taskNumber: tasks.taskNumber,
    projectName: projects.name,
    projectKeyPrefix: projects.keyPrefix,
};

const getWorkspaceTaskStatusFilter = (status: WorkspaceTaskStatusFilter) => {
    if (status === 'overdue') {
        return and(
            sql`${tasks.resolvedAt} is null`,
            sql`${tasks.dueDate} is not null`,
            sql`${tasks.dueDate} < now()`
        );
    }

    return sql`${tasks.resolvedAt} is null`;
};

export const getWorkspaceTasks = async (req: AuthRequest, res: Response): Promise<void> => {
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

        const status =
            req.query.status === 'overdue'
                ? 'overdue'
                : req.query.status === 'open'
                  ? 'open'
                  : null;
        if (!status) {
            badRequest(res, 'status must be either "open" or "overdue"');
            return;
        }

        const workspaceTasks = await db
            .select(workspaceTaskSelectFields)
            .from(tasks)
            .innerJoin(projects, eq(tasks.projectId, projects.id))
            .leftJoin(users, eq(tasks.assigneeId, users.id))
            .where(and(eq(tasks.workspaceId, workspaceId), getWorkspaceTaskStatusFilter(status)))
            .orderBy(asc(tasks.updatedAt));

        ok(res, workspaceTasks);
    } catch (error) {
        internalServerError(res, error);
    }
};
