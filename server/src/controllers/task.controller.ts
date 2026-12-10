import { Response } from 'express';
import { eq, and, sql, desc, gte } from 'drizzle-orm';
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
import {
    validateID,
    validateMaxLength,
    validateRequiredFields,
    validateString,
} from '../utils/fieldValidator';

const STATUS_ORDER = ['todo', 'in_progress', 'done'] as const;
const TASK_TITLE_MAX_LENGTH = 255;
const INITIALIZATION_GRACE_PERIOD_MINUTES = 5;
const IDENTICAL_ACTION_WINDOW_MINUTES = 15;
const SETUP_EVENT_TYPES = new Set<string>([
    'assignee_changed',
    'priority_changed',
    'due_date_changed',
    'status_changed',
]);

const isTaskStatus = (value: unknown): value is (typeof STATUS_ORDER)[number] =>
    typeof value === 'string' && STATUS_ORDER.includes(value as (typeof STATUS_ORDER)[number]);

const PRIORITY_ORDER = ['none', 'low', 'medium', 'high'] as const;

const isPriority = (value: unknown): value is (typeof PRIORITY_ORDER)[number] =>
    typeof value === 'string' && PRIORITY_ORDER.includes(value as (typeof PRIORITY_ORDER)[number]);

type ChangePayload = {
    field: string;
    from: string | null;
    to: string | null;
};

type DbTx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const recordTaskEvent = async (
    tx: DbTx,
    event: {
        taskId: number;
        actorId: number;
        eventType: string;
        changes?: ChangePayload[];
    }
) => {
    await tx.insert(taskEvents).values({
        taskId: event.taskId,
        actorId: event.actorId,
        eventType: event.eventType,
        changes: event.changes || [],
    });
};

const mergeChangesByField = (
    existingChanges: ChangePayload[],
    incomingChanges: ChangePayload[]
) => {
    const merged = [...existingChanges];

    for (const incoming of incomingChanges) {
        if (incoming.from === incoming.to) {
            continue;
        }

        const index = merged.findIndex((change) => change.field === incoming.field);

        if (index >= 0) {
            const existing = merged[index];
            const collapsed: ChangePayload = {
                field: existing.field,
                from: existing.from,
                to: incoming.to,
            };

            if (collapsed.from === collapsed.to) {
                merged.splice(index, 1);
            } else {
                merged[index] = collapsed;
            }
        } else {
            merged.push(incoming);
        }
    }

    return merged;
};

const recordTaskEventWithSmartBuffer = async (
    tx: DbTx,
    event: {
        taskId: number;
        actorId: number;
        eventType: string;
        changes?: ChangePayload[];
        taskCreatedAt: Date;
    }
) => {
    const now = new Date();
    const incomingChanges = (event.changes || []).filter((change) => change.from !== change.to);

    if (incomingChanges.length === 0) {
        return;
    }

    const graceWindowEnd = new Date(
        event.taskCreatedAt.getTime() + INITIALIZATION_GRACE_PERIOD_MINUTES * 60 * 1000
    );

    if (now <= graceWindowEnd && SETUP_EVENT_TYPES.has(event.eventType)) {
        const createdEvent = await tx
            .select({ id: taskEvents.id, changes: taskEvents.changes })
            .from(taskEvents)
            .where(
                and(
                    eq(taskEvents.taskId, event.taskId),
                    eq(taskEvents.actorId, event.actorId),
                    eq(taskEvents.eventType, 'task_created')
                )
            )
            .orderBy(desc(taskEvents.createdAt))
            .limit(1);

        if (createdEvent.length > 0) {
            const mergedChanges = mergeChangesByField(
                (createdEvent[0].changes as ChangePayload[] | null) || [],
                incomingChanges
            );

            await tx
                .update(taskEvents)
                .set({ changes: mergedChanges, updatedAt: now })
                .where(eq(taskEvents.id, createdEvent[0].id));

            return;
        }
    }

    const groupedWindowStart = new Date(
        now.getTime() - IDENTICAL_ACTION_WINDOW_MINUTES * 60 * 1000
    );

    const groupedEvent = await tx
        .select({ id: taskEvents.id, changes: taskEvents.changes })
        .from(taskEvents)
        .where(
            and(
                eq(taskEvents.taskId, event.taskId),
                eq(taskEvents.actorId, event.actorId),
                eq(taskEvents.eventType, event.eventType),
                gte(taskEvents.createdAt, groupedWindowStart)
            )
        )
        .orderBy(desc(taskEvents.createdAt))
        .limit(1);

    if (groupedEvent.length > 0) {
        const mergedChanges = mergeChangesByField(
            (groupedEvent[0].changes as ChangePayload[] | null) || [],
            incomingChanges
        );

        if (mergedChanges.length === 0) {
            await tx.delete(taskEvents).where(eq(taskEvents.id, groupedEvent[0].id));

            return;
        }

        await tx
            .update(taskEvents)
            .set({ changes: mergedChanges, updatedAt: now })
            .where(eq(taskEvents.id, groupedEvent[0].id));

        return;
    }

    const latestSameActionEvent = await tx
        .select({ id: taskEvents.id, changes: taskEvents.changes })
        .from(taskEvents)
        .where(
            and(
                eq(taskEvents.taskId, event.taskId),
                eq(taskEvents.actorId, event.actorId),
                eq(taskEvents.eventType, event.eventType)
            )
        )
        .orderBy(desc(taskEvents.createdAt))
        .limit(1);

    if (latestSameActionEvent.length > 0) {
        const mergedChanges = mergeChangesByField(
            (latestSameActionEvent[0].changes as ChangePayload[] | null) || [],
            incomingChanges
        );

        if (mergedChanges.length === 0) {
            await tx.delete(taskEvents).where(eq(taskEvents.id, latestSameActionEvent[0].id));
            return;
        }

        await tx
            .update(taskEvents)
            .set({ changes: mergedChanges, updatedAt: now })
            .where(eq(taskEvents.id, latestSameActionEvent[0].id));

        return;
    }

    await recordTaskEvent(tx, {
        taskId: event.taskId,
        actorId: event.actorId,
        eventType: event.eventType,
        changes: incomingChanges,
    });
};

const checkProjectAccess = async (projectId: number, userId: number): Promise<boolean> => {
    const projectResult = await db.select().from(projects).where(eq(projects.id, projectId));

    const project = projectResult[0];
    if (!project) return false;

    const membership = await db
        .select()
        .from(workspaceMembers)
        .where(
            and(
                eq(workspaceMembers.workspaceId, project.workspaceId),
                eq(workspaceMembers.userId, userId)
            )
        );

    return membership.length > 0;
};

export const createTask = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const missingFields = validateRequiredFields(req.body || {}, ['title', 'projectId']);
        if (missingFields) {
            badRequest(res, missingFields);
            return;
        }

        const { title, description, status, priority, projectId, assigneeId, dueDate } = req.body;
        const parsedProjectId = validateID(projectId);
        if (!parsedProjectId) {
            badRequest(res, 'Invalid project ID');
            return;
        }

        if (description !== undefined && description !== null) {
            const descriptionError = validateString(description, 'description');
            if (descriptionError) {
                badRequest(res, descriptionError);
                return;
            }
        }

        if (status !== undefined && !isTaskStatus(status)) {
            badRequest(res, 'Invalid status value');
            return;
        }

        if (priority !== undefined && priority !== null && !isPriority(priority)) {
            badRequest(res, 'Invalid priority value');
            return;
        }

        const parsedAssigneeId = assigneeId == null ? null : validateID(assigneeId);
        if (assigneeId != null && !parsedAssigneeId) {
            badRequest(res, 'Invalid assigneeId');
            return;
        }

        if (
            dueDate !== undefined &&
            dueDate !== null &&
            (typeof dueDate !== 'string' || !dueDate.trim())
        ) {
            badRequest(res, 'Invalid due date format. Use a valid ISO date string.');
            return;
        }

        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const hasAccess = await checkProjectAccess(parsedProjectId, userId);
        if (!hasAccess) {
            forbidden(res, 'You are not allowed to this project');
            return;
        }

        const titleLengthError = validateMaxLength(title, 'title', TASK_TITLE_MAX_LENGTH);
        if (titleLengthError) {
            badRequest(res, titleLengthError);
            return;
        }

        const parsedDueDate = dueDate ? new Date(dueDate) : null;
        if (parsedDueDate && Number.isNaN(parsedDueDate.getTime())) {
            badRequest(res, 'Invalid due date format. Use a valid ISO date string.');
            return;
        }
        const taskStatus = status ?? 'todo';
        const now = new Date();

        // Get project to retrieve workspace_id
        const projectResult = await db
            .select()
            .from(projects)
            .where(eq(projects.id, parsedProjectId));

        const project = projectResult[0];
        if (!project) {
            notFound(res, 'Project not found');
            return;
        }

        if (parsedAssigneeId !== null) {
            const assigneeIsMember = await checkProjectAccess(parsedProjectId, parsedAssigneeId);
            if (!assigneeIsMember) {
                badRequest(res, 'Assignee must be a member of the workspace');
                return;
            }
        }

        const result = await db.transaction(async (tx) => {
            let attempts = 0;
            while (attempts < 5) {
                attempts += 1;
                const maxRow = await tx
                    .select({ maxNum: sql<number>`COALESCE(MAX(${tasks.taskNumber}), 0)` })
                    .from(tasks)
                    .where(eq(tasks.projectId, parsedProjectId));
                const currentMax =
                    maxRow && maxRow[0] && (maxRow[0] as any).maxNum
                        ? (maxRow[0] as any).maxNum
                        : 0;
                try {
                    const newTask = await tx
                        .insert(tasks)
                        .values({
                            title,
                            description,
                            status: taskStatus,
                            startedAt: taskStatus === 'todo' ? null : now,
                            resolvedAt: taskStatus === 'done' ? now : null,
                            completedById: taskStatus === 'done' ? userId : null,
                            createdById: userId,
                            priority: priority || null,
                            projectId: parsedProjectId,
                            workspaceId: project.workspaceId,
                            assigneeId: parsedAssigneeId,
                            dueDate: parsedDueDate,
                            taskNumber: currentMax + 1,
                        })
                        .returning();

                    const changes: ChangePayload[] = [
                        { field: 'status', from: null, to: taskStatus },
                    ];
                    if (priority) {
                        changes.push({ field: 'priority', from: null, to: priority });
                    }
                    if (assigneeId) {
                        changes.push({ field: 'assigneeId', from: null, to: String(assigneeId) });
                    }
                    if (parsedDueDate) {
                        changes.push({
                            field: 'dueDate',
                            from: null,
                            to: parsedDueDate.toISOString(),
                        });
                    }
                    await recordTaskEvent(tx, {
                        taskId: newTask[0].id,
                        actorId: userId,
                        eventType: 'task_created',
                        changes,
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
            task: result[0],
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const getTask = async (req: AuthRequest, res: Response): Promise<void> => {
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

        const taskResult = await db.select().from(tasks).where(eq(tasks.id, taskId));

        const task = taskResult[0];
        if (!task) {
            notFound(res, 'Task not found');
            return;
        }

        const hasAccess = await checkProjectAccess(task.projectId, userId);
        if (!hasAccess) {
            forbidden(res, 'You are not allowed to view this task');
            return;
        }

        ok(res, { task: task });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const getTaskEvents = async (req: AuthRequest, res: Response): Promise<void> => {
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

        const taskResult = await db.select().from(tasks).where(eq(tasks.id, taskId));

        const task = taskResult[0];
        if (!task) {
            notFound(res, 'Task not found');
            return;
        }

        const hasAccess = await checkProjectAccess(task.projectId, userId);
        if (!hasAccess) {
            forbidden(res, 'You are not allowed to view this task');
            return;
        }

        const events = await db
            .select({
                id: taskEvents.id,
                taskId: taskEvents.taskId,
                eventType: taskEvents.eventType,
                changes: taskEvents.changes,
                createdAt: taskEvents.createdAt,
                updatedAt: taskEvents.updatedAt,
                actorId: taskEvents.actorId,
                actorName: users.name,
                actorAvatarColor: users.avatarColor,
            })
            .from(taskEvents)
            .leftJoin(users, eq(taskEvents.actorId, users.id))
            .where(eq(taskEvents.taskId, taskId))
            .orderBy(desc(taskEvents.createdAt));

        ok(res, {
            events: events.map((event) => ({
                ...event,
                createdAt: event.updatedAt > event.createdAt ? event.updatedAt : event.createdAt,
                changes: event.changes || [],
            })),
        });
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

        const body = req.body ?? {};
        const { title, description, status, priority, assigneeId, dueDate } = body;
        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const taskResult = await db.select().from(tasks).where(eq(tasks.id, taskId));

        const task = taskResult[0];
        if (!task) {
            notFound(res, 'Task not found');
            return;
        }

        const hasAccess = await checkProjectAccess(task.projectId, userId);
        if (!hasAccess) {
            forbidden(res, 'You are not allowed to edit this task');
            return;
        }

        const mutableKeys = ['title', 'description', 'status', 'priority', 'assigneeId', 'dueDate'];
        const provided = mutableKeys.filter((k) =>
            Object.prototype.hasOwnProperty.call(body, k)
        );

        if (provided.length === 0) {
            badRequest(res, 'No updatable field provided');
            return;
        }

        if (provided.length > 1) {
            badRequest(res, 'Only one field may be updated per request');
            return;
        }

        const field = provided[0];
        const now = new Date();

        const updatedTask = await db.transaction(async (tx) => {
            let updatedRows;

            if (field === 'title') {
                const missingTitle = validateRequiredFields({ title }, ['title']);
                if (missingTitle) {
                    badRequest(res, missingTitle);
                    return;
                }

                const titleLengthError = validateMaxLength(title, 'title', TASK_TITLE_MAX_LENGTH);
                if (titleLengthError) {
                    badRequest(res, titleLengthError);
                    return;
                }

                if (!title || title === task.title) {
                    badRequest(res, 'No change detected for title');
                    return;
                }

                updatedRows = await tx
                    .update(tasks)
                    .set({ title, updatedAt: now })
                    .where(eq(tasks.id, taskId))
                    .returning();

                await recordTaskEventWithSmartBuffer(tx, {
                    taskId,
                    actorId: userId,
                    eventType: 'title_changed',
                    changes: [{ field: 'title', from: task.title, to: title }],
                    taskCreatedAt: task.createdAt,
                });
            } else if (field === 'description') {
                const newDesc = description === null ? null : description;
                const descriptionError =
                    newDesc === null ? null : validateString(newDesc, 'description');
                if (descriptionError) {
                    badRequest(res, descriptionError);
                    return;
                }

                if (newDesc === task.description) {
                    badRequest(res, 'No change detected for description');
                    return;
                }

                updatedRows = await tx
                    .update(tasks)
                    .set({ description: newDesc, updatedAt: now })
                    .where(eq(tasks.id, taskId))
                    .returning();

                await recordTaskEventWithSmartBuffer(tx, {
                    taskId,
                    actorId: userId,
                    eventType: 'description_changed',
                    changes: [
                        {
                            field: 'description',
                            from: task.description || null,
                            to: newDesc || null,
                        },
                    ],
                    taskCreatedAt: task.createdAt,
                });
            } else if (field === 'status') {
                if (!isTaskStatus(status)) {
                    badRequest(res, 'Invalid status value');
                    return;
                }

                if (status === task.status) {
                    badRequest(res, 'No change detected for status');
                    return;
                }

                const nextStartedAt = status === 'todo' ? null : (task.startedAt ?? now);
                const nextResolvedAt = status === 'done' ? now : null;
                const nextCompletedById = status === 'done' ? userId : null;

                updatedRows = await tx
                    .update(tasks)
                    .set({
                        status,
                        startedAt: nextStartedAt,
                        resolvedAt: nextResolvedAt,
                        completedById: nextCompletedById,
                        updatedAt: now,
                    })
                    .where(eq(tasks.id, taskId))
                    .returning();

                const eventType =
                    status === 'done'
                        ? 'task_resolved'
                        : task.status === 'done'
                          ? 'task_reopened'
                          : 'status_changed';

                await recordTaskEventWithSmartBuffer(tx, {
                    taskId,
                    actorId: userId,
                    eventType,
                    changes: [{ field: 'status', from: task.status, to: status }],
                    taskCreatedAt: task.createdAt,
                });
            } else if (field === 'priority') {
                const newPriority = priority === undefined ? null : priority;

                if (newPriority === task.priority) {
                    badRequest(res, 'No change detected for priority');
                    return;
                }

                if (newPriority !== null && !isPriority(newPriority)) {
                    badRequest(res, 'Invalid priority value');
                    return;
                }

                updatedRows = await tx
                    .update(tasks)
                    .set({ priority: newPriority, updatedAt: now })
                    .where(eq(tasks.id, taskId))
                    .returning();

                await recordTaskEventWithSmartBuffer(tx, {
                    taskId,
                    actorId: userId,
                    eventType: 'priority_changed',
                    changes: [{ field: 'priority', from: task.priority || null, to: newPriority }],
                    taskCreatedAt: task.createdAt,
                });
            } else if (field === 'assigneeId') {
                if (assigneeId === task.assigneeId) {
                    badRequest(res, 'No change detected for assignee');
                    return;
                }

                if (assigneeId !== null && assigneeId !== undefined) {
                    const assigneeNum = validateID(assigneeId);
                    if (!assigneeNum) {
                        badRequest(res, 'Invalid assigneeId');
                        return;
                    }

                    const isMember = await checkProjectAccess(task.projectId, assigneeNum);
                    if (!isMember) {
                        badRequest(res, 'Assignee must be a member of the workspace');
                        return;
                    }

                    const newAssignee = assigneeNum;
                    updatedRows = await tx
                        .update(tasks)
                        .set({ assigneeId: newAssignee, updatedAt: now })
                        .where(eq(tasks.id, taskId))
                        .returning();

                    await recordTaskEventWithSmartBuffer(tx, {
                        taskId,
                        actorId: userId,
                        eventType: 'assignee_changed',
                        changes: [
                            {
                                field: 'assigneeId',
                                from: task.assigneeId ? String(task.assigneeId) : null,
                                to: newAssignee ? String(newAssignee) : null,
                            },
                        ],
                        taskCreatedAt: task.createdAt,
                    });
                } else {
                    const newAssignee = null;
                    updatedRows = await tx
                        .update(tasks)
                        .set({ assigneeId: newAssignee, updatedAt: now })
                        .where(eq(tasks.id, taskId))
                        .returning();

                    await recordTaskEventWithSmartBuffer(tx, {
                        taskId,
                        actorId: userId,
                        eventType: 'assignee_changed',
                        changes: [
                            {
                                field: 'assigneeId',
                                from: task.assigneeId ? String(task.assigneeId) : null,
                                to: null,
                            },
                        ],
                        taskCreatedAt: task.createdAt,
                    });
                }
            } else if (field === 'dueDate') {
                if (
                    dueDate !== null &&
                    dueDate !== undefined &&
                    (typeof dueDate !== 'string' || !dueDate.trim())
                ) {
                    badRequest(res, 'Invalid due date format. Use a valid ISO date string.');
                    return;
                }

                const parsed = dueDate === null ? null : dueDate ? new Date(dueDate) : null;
                if (parsed && Number.isNaN(parsed.getTime())) {
                    badRequest(res, 'Invalid due date format. Use a valid ISO date string.');
                    return;
                }
                const fromVal = task.dueDate ? task.dueDate.toISOString() : null;
                const toVal = parsed ? parsed.toISOString() : null;
                if (fromVal === toVal) {
                    badRequest(res, 'No change detected for dueDate');
                    return;
                }

                updatedRows = await tx
                    .update(tasks)
                    .set({ dueDate: parsed, updatedAt: now })
                    .where(eq(tasks.id, taskId))
                    .returning();

                await recordTaskEventWithSmartBuffer(tx, {
                    taskId,
                    actorId: userId,
                    eventType: 'due_date_changed',
                    changes: [{ field: 'dueDate', from: fromVal, to: toVal }],
                    taskCreatedAt: task.createdAt,
                });
            } else {
                badRequest(res, 'Unsupported field');
                return;
            }

            return updatedRows;
        });

        if (!updatedTask || updatedTask.length === 0) {
            return;
        }

        const fullTask = await db
            .select({
                id: tasks.id,
                title: tasks.title,
                description: tasks.description,
                status: tasks.status,
                priority: tasks.priority,
                createdAt: tasks.createdAt,
                updatedAt: tasks.updatedAt,
                dueDate: tasks.dueDate,
                projectId: tasks.projectId,
                taskNumber: tasks.taskNumber,
                assigneeId: tasks.assigneeId,
                assigneeName: users.name,
                assigneeAvatarColor: users.avatarColor,
                startedAt: tasks.startedAt,
                resolvedAt: tasks.resolvedAt,
                completedById: tasks.completedById,
            })
            .from(tasks)
            .leftJoin(users, eq(tasks.assigneeId, users.id))
            .where(eq(tasks.id, taskId));

        ok(res, {
            message: 'Task updated',
            task: fullTask[0] || updatedTask[0],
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

        const taskResult = await db.select().from(tasks).where(eq(tasks.id, taskId));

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
            await tx.delete(taskEvents).where(eq(taskEvents.taskId, taskId));

            await tx.delete(tasks).where(eq(tasks.id, taskId));
        });

        noContent(res);
    } catch (error) {
        internalServerError(res, error);
    }
};
