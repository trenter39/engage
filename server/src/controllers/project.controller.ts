import { Response } from 'express';
import { sql, eq, and, desc } from 'drizzle-orm';
import { db } from '../db/db';
import {
    tasks,
    projects,
    workspaceMembers,
    users,
    workspaces,
    taskEvents,
    comments,
} from '../db/schema';
import { AuthRequest } from '../middleware/auth.middleware';
import { validateID, validateMaxLength, validateRequiredFields } from '../utils/fieldValidator';
import {
    ok,
    created,
    noContent,
    badRequest,
    unauthorized,
    forbidden,
    notFound,
    internalServerError,
} from '../utils/httpResponses';

const buildPrefixCandidates = (name: string): string[] => {
    const cleaned = (name || '').replace(/[^A-Za-z]/g, '').toUpperCase();
    const base = cleaned || 'PRJ';
    const candidates = new Set<string>();

    for (let length = 3; length <= 4; length += 1) {
        if (base.length >= length) {
            candidates.add(base.slice(0, length));
        } else {
            candidates.add(base.padEnd(length, 'X'));
        }
    }

    candidates.add('PRJ');

    return Array.from(candidates);
};

const resolveKeyPrefix = async (
    workspaceId: number,
    name: string,
    excludeProjectId?: number
): Promise<string> => {
    const candidates = buildPrefixCandidates(name);

    for (const candidate of candidates) {
        const conflict = await db
            .select({ id: projects.id })
            .from(projects)
            .where(
                and(
                    eq(projects.workspaceId, workspaceId),
                    eq(projects.keyPrefix, candidate),
                    excludeProjectId ? sql`${projects.id} <> ${excludeProjectId}` : sql`true`
                )
            )
            .limit(1);

        if (conflict.length === 0) {
            return candidate;
        }
    }

    let suffix = 1;
    while (suffix <= 99) {
        const fallback =
            `${candidates[0].slice(0, Math.max(1, 4 - String(suffix).length))}${suffix}`.slice(
                0,
                4
            );
        const conflict = await db
            .select({ id: projects.id })
            .from(projects)
            .where(
                and(
                    eq(projects.workspaceId, workspaceId),
                    eq(projects.keyPrefix, fallback),
                    excludeProjectId ? sql`${projects.id} <> ${excludeProjectId}` : sql`true`
                )
            )
            .limit(1);

        if (conflict.length === 0) {
            return fallback;
        }

        suffix += 1;
    }

    throw new Error('Unable to resolve a unique project prefix');
};

const checkWorkspaceAccess = async (workspaceId: number, userId: number): Promise<boolean> => {
    const membership = await db
        .select()
        .from(workspaceMembers)
        .where(
            and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId))
        );

    return membership.length > 0;
};

const checkWorkspaceManageAccess = async (
    workspaceId: number,
    userId: number
): Promise<boolean> => {
    const workspaceResult = await db
        .select({ ownerId: workspaces.ownerId })
        .from(workspaces)
        .where(eq(workspaces.id, workspaceId));

    const workspace = workspaceResult[0];
    if (!workspace) {
        return false;
    }

    if (workspace.ownerId === userId) {
        return true;
    }

    const membership = await db
        .select({ role: workspaceMembers.role })
        .from(workspaceMembers)
        .where(
            and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId))
        );

    const role = membership[0]?.role;
    return role === 'admin' || role === 'owner';
};

export const createProject = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const missingFields = validateRequiredFields(req.body || {}, ['name', 'workspaceId']);
        if (missingFields) {
            badRequest(res, missingFields);
            return;
        }

        const { name, workspaceId } = req.body;
        const nameError = validateMaxLength(name, 'name', 255);
        if (nameError) {
            badRequest(res, nameError);
            return;
        }

        const parsedWorkspaceId = validateID(workspaceId);
        if (!parsedWorkspaceId) {
            badRequest(res, 'Invalid workspace ID');
            return;
        }

        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const hasManageAccess = await checkWorkspaceManageAccess(parsedWorkspaceId, userId);
        if (!hasManageAccess) {
            forbidden(res, 'Only workspace admins or owner can create projects');
            return;
        }

        const keyPrefix = await resolveKeyPrefix(parsedWorkspaceId, name);

        const newProject = await db
            .insert(projects)
            .values({
                name,
                workspaceId: parsedWorkspaceId,
                keyPrefix,
            })
            .returning();

        created(res, {
            message: 'Project successfully created',
            project: newProject[0],
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const getProject = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const projectId = validateID(req.params.id);
        if (!projectId) {
            badRequest(res, 'Invalid project ID');
            return;
        }

        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const projectResult = await db.select().from(projects).where(eq(projects.id, projectId));

        const project = projectResult[0];

        if (!project) {
            notFound(res, 'Project not found');
            return;
        }

        const hasAccess = await checkWorkspaceAccess(project.workspaceId, userId);

        if (!hasAccess) {
            forbidden(res, 'Access denied. You must be a member to view this project');
            return;
        }

        ok(res, {
            project: project,
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const updateProject = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const projectId = validateID(req.params.id);
        if (!projectId) {
            badRequest(res, 'Invalid project ID');
            return;
        }

        const missingFields = validateRequiredFields(req.body || {}, ['name']);
        if (missingFields) {
            badRequest(res, missingFields);
            return;
        }

        const { name } = req.body;
        const nameError = validateMaxLength(name, 'name', 255);
        if (nameError) {
            badRequest(res, nameError);
            return;
        }

        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const projectResult = await db.select().from(projects).where(eq(projects.id, projectId));

        const project = projectResult[0];
        if (!project) {
            notFound(res, 'Project not found');
            return;
        }

        const hasManageAccess = await checkWorkspaceManageAccess(project.workspaceId, userId);
        if (!hasManageAccess) {
            forbidden(res, 'Only workspace admins or owner can edit this project');
            return;
        }

        const nextKeyPrefix =
            name !== project.name
                ? await resolveKeyPrefix(project.workspaceId, name, projectId)
                : project.keyPrefix;

        const updatedProject = await db
            .update(projects)
            .set({
                name,
                keyPrefix: nextKeyPrefix,
            })
            .where(eq(projects.id, projectId))
            .returning();

        ok(res, {
            message: 'Project updated',
            project: updatedProject[0],
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const deleteProject = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const projectId = validateID(req.params.id);
        if (!projectId) {
            badRequest(res, 'Invalid project ID');
            return;
        }

        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const projectResult = await db.select().from(projects).where(eq(projects.id, projectId));

        const project = projectResult[0];
        if (!project) {
            notFound(res, 'Project not found');
            return;
        }

        const hasManageAccess = await checkWorkspaceManageAccess(project.workspaceId, userId);
        if (!hasManageAccess) {
            forbidden(res, 'Only workspace admins or owner can delete this project');
            return;
        }

        await db.delete(tasks).where(eq(tasks.projectId, projectId));
        await db.delete(projects).where(eq(projects.id, projectId));

        noContent(res);
    } catch (error) {
        internalServerError(res, error);
    }
};

export const getProjectTasks = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const projectId = validateID(req.params.id);
        if (!projectId) {
            badRequest(res, 'Invalid project ID');
            return;
        }

        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const projectResult = await db.select().from(projects).where(eq(projects.id, projectId));

        const project = projectResult[0];

        if (!project) {
            notFound(res, 'Project not found');
            return;
        }

        const hasAccess = await checkWorkspaceAccess(project.workspaceId, userId);

        if (!hasAccess) {
            forbidden(
                res,
                'Access denied. You must be a workspace owner or member to view project tasks'
            );
            return;
        }

        const projectTasks = await db
            .select({
                id: tasks.id,
                title: tasks.title,
                description: tasks.description,
                status: tasks.status,
                priority: tasks.priority,
                createdAt: tasks.createdAt,
                dueDate: tasks.dueDate,
                assigneeId: tasks.assigneeId,
                assigneeName: users.name,
                assigneeAvatarColor: users.avatarColor,
                projectKeyPrefix: projects.keyPrefix,
                taskNumber: tasks.taskNumber,
                startedAt: tasks.startedAt,
                resolvedAt: tasks.resolvedAt,
                completedById: tasks.completedById,
            })
            .from(tasks)
            .innerJoin(projects, eq(tasks.projectId, projects.id))
            .leftJoin(users, eq(tasks.assigneeId, users.id))
            .where(eq(tasks.projectId, projectId));

        ok(res, projectTasks);
    } catch (error) {
        internalServerError(res, error);
    }
};

export const getProjectActivity = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const projectId = validateID(req.params.id);
        if (!projectId) {
            badRequest(res, 'Invalid project ID');
            return;
        }

        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const projectResult = await db.select().from(projects).where(eq(projects.id, projectId));

        const project = projectResult[0];

        if (!project) {
            notFound(res, 'Project not found');
            return;
        }

        const hasAccess = await checkWorkspaceAccess(project.workspaceId, userId);

        if (!hasAccess) {
            forbidden(
                res,
                'Access denied. You must be a workspace owner or member to view project activity'
            );
            return;
        }

        // Fetch all task events for tasks in this project
        const projectEvents = await db
            .select({
                id: taskEvents.id,
                taskId: taskEvents.taskId,
                eventType: taskEvents.eventType,
                changes: taskEvents.changes,
                createdAt: taskEvents.createdAt,
                actorId: taskEvents.actorId,
                actorName: users.name,
                actorAvatarColor: users.avatarColor,
                taskKey: sql<string>`CONCAT(${projects.keyPrefix}, '-', ${tasks.taskNumber})`,
                taskTitle: tasks.title,
            })
            .from(taskEvents)
            .innerJoin(tasks, eq(taskEvents.taskId, tasks.id))
            .innerJoin(projects, eq(tasks.projectId, projects.id))
            .leftJoin(users, eq(taskEvents.actorId, users.id))
            .where(eq(tasks.projectId, projectId))
            .orderBy(desc(taskEvents.createdAt));

        // Fetch all comments for tasks in this project
        const projectComments = await db
            .select({
                id: comments.id,
                taskId: comments.taskId,
                userId: comments.userId,
                userName: users.name,
                userAvatarColor: users.avatarColor,
                message: comments.message,
                createdAt: comments.createdAt,
                updatedAt: comments.updatedAt,
                taskKey: sql<string>`CONCAT(${projects.keyPrefix}, '-', ${tasks.taskNumber})`,
                taskTitle: tasks.title,
            })
            .from(comments)
            .innerJoin(tasks, eq(comments.taskId, tasks.id))
            .innerJoin(projects, eq(tasks.projectId, projects.id))
            .leftJoin(users, eq(comments.userId, users.id))
            .where(eq(tasks.projectId, projectId))
            .orderBy(desc(comments.createdAt));

        ok(res, {
            events: projectEvents,
            comments: projectComments,
        });
    } catch (error) {
        internalServerError(res, error);
    }
};
