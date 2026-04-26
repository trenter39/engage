import { Response } from 'express';
import { eq, and } from 'drizzle-orm';
import { db } from '../db/db';
import { tasks, projects, workspaceMembers } from '../db/schema';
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

        const newTask = await db.insert(tasks).values({
            title,
            description,
            status: status || 'todo',
            priority: priority || 'medium',
            projectId,
            assigneeId: assigneeId || null,
            dueDate: parsedDueDate,
        }).returning();

        created(res, {
            message: 'Task successfully created',
            task: newTask[0]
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

        const projectTasks = await db.select().from(tasks).where(eq(tasks.projectId, projectId));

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

        const updatedTask = await db.update(tasks).set({
            ...(title && { title }),
            ...(description !== undefined && { description }),
            ...(status && { status }),
            ...(priority && { priority }),
            ...(assigneeId !== undefined && { assigneeId }),
            ...(dueDate !== undefined && { dueDate: parsedDueDate }),
            updatedAt: new Date(),
        }).where(eq(tasks.id, taskId)).returning();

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

        await db
            .delete(tasks)
            .where(eq(tasks.id, taskId));

        noContent(res);
    } catch (error) {
        internalServerError(res, error);
    }
};