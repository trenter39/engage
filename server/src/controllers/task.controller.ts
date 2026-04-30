import { Response } from 'express';
import { eq, and, sql } from 'drizzle-orm';
import { db } from '../db/db';
import { tasks, projects, workspaceMembers, taskEvents, users } from '../db/schema';
import { AuthRequest } from '../middleware/auth.middleware';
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
import { validateID, validateRequiredFields } from '../utils/fieldValidator';

const STATUS_ORDER = ['todo', 'in_progress', 'done', 'canceled'] as const;

const isTaskStatus = (value: unknown): value is typeof STATUS_ORDER[number] =>
    typeof value === 'string' && STATUS_ORDER.includes(value as typeof STATUS_ORDER[number]);

const recordTaskEvent = async (
    tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
    event: {
        taskId: number;
        actorId: number;
        eventType: string;
        fromStatus?: string | null;
        toStatus?: string | null;
        fromAssigneeId?: number | null;
        toAssigneeId?: number | null;
    }
) => {
    await tx.insert(taskEvents).values(event);
};

const checkProjectAccess = async (projectId: number, userId: number): Promise<boolean> => {
    const projectResult = await db
        .select()
        .from(projects)
        .where(eq(projects.id, projectId));

    const project = projectResult[0];
    if (!project) return false;

    const membership = await db.select().from(workspaceMembers).where(
        and(
            eq(workspaceMembers.workspaceId, project.workspaceId),
            eq(workspaceMembers.userId, userId)
        )
    );

    return membership.length > 0;
};

export const createTask = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const missingFields = validateRequiredFields(
            req.body || {},
            ['title', 'projectId']
        );
        if (missingFields) {
            badRequest(res, missingFields);
            return;
        }

        const { title, description, status, priority, projectId, assigneeId, dueDate } = req.body;
        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const hasAccess = await checkProjectAccess(projectId, userId);
        if (!hasAccess) {
            forbidden(res, 'You are not allowed to this project');
            return;
        }

        const parsedDueDate = dueDate ? new Date(dueDate) : null;
        const taskStatus = isTaskStatus(status) ? status : 'todo';
        const now = new Date();

        const result = await db.transaction(async (tx) => {
            let attempts = 0;
            while (attempts < 5) {
                attempts += 1;
                const maxRow = await tx.select({ maxNum: sql<number>`COALESCE(MAX(${tasks.taskNumber}), 0)` }).from(tasks).where(eq(tasks.projectId, projectId));
                const currentMax = (maxRow && maxRow[0] && (maxRow[0] as any).maxNum) ? (maxRow[0] as any).maxNum : 0;
                try {
                    const newTask = await tx.insert(tasks).values({
                        title,
                        description,
                        status: taskStatus,
                        startedAt: taskStatus === 'todo' || taskStatus === 'canceled' ? null : now,
                        resolvedAt: taskStatus === 'done' ? now : null,
                        completedById: taskStatus === 'done' ? userId : null,
                        priority: priority || null,
                        projectId,
                        assigneeId: assigneeId || null,
                        dueDate: parsedDueDate,
                        taskNumber: currentMax + 1,
                    }).returning();

                    await recordTaskEvent(tx, {
                        taskId: newTask[0].id,
                        actorId: userId,
                        eventType: 'created',
                        toStatus: taskStatus,
                        toAssigneeId: assigneeId || null,
                    });

                    return newTask;
                } catch (err) {
                    throw err;
                }
            }
            throw new Error('Could not allocate task number after multiple attempts');
        });

        created(res, {
            message: 'Task successfully created',
            task: result[0]
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const getProjectTasks = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const projectId = validateID(req.params.projectId);
        if (!projectId) {
            badRequest(res, 'Invalid project ID');
            return;
        }

        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const hasAccess = await checkProjectAccess(projectId, userId);
        if (!hasAccess) {
            forbidden(res, 'You are not allowed to this project');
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

export const updateTask = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const taskId = validateID(req.params.id);
        if (!taskId) {
            badRequest(res, 'Invalid task ID');
            return;
        }

        const { title, description, status, priority, assigneeId, dueDate } = req.body;
        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const taskResult = await db
            .select()
            .from(tasks)
            .where(eq(tasks.id, taskId));

        const task = taskResult[0];
        if (!task) {
            notFound(res, 'Task not found');
            return;
        }

        const hasAccess = await checkProjectAccess(task.projectId, userId);
        if (!hasAccess) {
            forbidden(res, 'You are not allow to edit this task');
            return;
        }

        const parsedDueDate = dueDate ? new Date(dueDate) : task.dueDate;
        const nextStatus = isTaskStatus(status) ? status : task.status;
        const hasStatusChange = isTaskStatus(status) && status !== task.status;
        const hasAssigneeChange = assigneeId !== undefined && assigneeId !== task.assigneeId;
        const now = new Date();

        const updatedTask = await db.transaction(async (tx) => {
            const nextStartedAt = hasStatusChange
                ? (nextStatus === 'todo' || nextStatus === 'canceled'
                    ? null
                    : (task.startedAt ?? now))
                : task.startedAt;

            const nextResolvedAt = hasStatusChange
                ? (nextStatus === 'done' ? now : null)
                : task.resolvedAt;

            const nextCompletedById = hasStatusChange
                ? (nextStatus === 'done' ? userId : null)
                : task.completedById;

            const updatedRows = await tx.update(tasks).set({
                ...(title && { title }),
                ...(description !== undefined && { description }),
                ...(isTaskStatus(status) && { status }),
                ...(hasStatusChange && {
                    startedAt: nextStartedAt,
                    resolvedAt: nextResolvedAt,
                    completedById: nextCompletedById,
                }),
                ...(priority && { priority }),
                ...(assigneeId !== undefined && { assigneeId }),
                ...(dueDate !== undefined && { dueDate: parsedDueDate }),
                updatedAt: now,
            }).where(eq(tasks.id, taskId)).returning();

            if (hasStatusChange) {
                await recordTaskEvent(tx, {
                    taskId,
                    actorId: userId,
                    eventType: 'status_changed',
                    fromStatus: task.status,
                    toStatus: nextStatus,
                    fromAssigneeId: task.assigneeId,
                    toAssigneeId: assigneeId !== undefined ? assigneeId : task.assigneeId,
                });
            }

            if (hasAssigneeChange) {
                await recordTaskEvent(tx, {
                    taskId,
                    actorId: userId,
                    eventType: 'assignee_changed',
                    fromAssigneeId: task.assigneeId,
                    toAssigneeId: assigneeId,
                    fromStatus: task.status,
                    toStatus: nextStatus,
                });
            }

            return updatedRows;
        });

        ok(res, {
            message: 'Task updated',
            task: updatedTask[0]
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const deleteTask = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const taskId = validateID(req.params.id);
        if (!taskId) {
            badRequest(res, 'Invalid task ID');
            return;
        }

        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const taskResult = await db
            .select()
            .from(tasks)
            .where(eq(tasks.id, taskId));

        const task = taskResult[0];
        if (!task) {
            notFound(res, 'Task not found');
            return;
        }

        const hasAccess = await checkProjectAccess(task.projectId, userId);
        if (!hasAccess) {
            forbidden(res, 'You are not allowed to delete this task');
            return;
        }

        await db.transaction(async (tx) => {
            await tx
                .delete(taskEvents)
                .where(eq(taskEvents.taskId, taskId));

            await tx
                .delete(tasks)
                .where(eq(tasks.id, taskId));
        });

        noContent(res);
    } catch (error) {
        internalServerError(res, error);
    }
};