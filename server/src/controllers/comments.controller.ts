import { Response } from 'express';
import { eq, and } from 'drizzle-orm';
import { db } from '../db/db';
import { comments, tasks, projects, workspaceMembers, taskEvents, users } from '../db/schema';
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
import { validateID, validateMaxLength, validateRequiredFields } from '../utils/fieldValidator';

const COMMENT_MAX_LENGTH = 5000;

const recordCommentEvent = async (
    tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
    taskId: number,
    actorId: number,
    commentId: number
) => {
    await tx.insert(taskEvents).values({
        taskId,
        actorId,
        commentId,
        eventType: 'comment_added',
        changes: [],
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

export const getTaskComments = async (req: AuthRequest, res: Response): Promise<void> => {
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

        const taskComments = await db
            .select({
                id: comments.id,
                taskId: comments.taskId,
                userId: comments.userId,
                userName: users.name,
                userAvatarColor: users.avatarColor,
                message: comments.message,
                createdAt: comments.createdAt,
                updatedAt: comments.updatedAt,
            })
            .from(comments)
            .leftJoin(users, eq(comments.userId, users.id))
            .where(eq(comments.taskId, taskId))
            .orderBy(comments.createdAt);

        ok(res, {
            comments: taskComments,
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const createComment = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const taskId = validateID(req.params.id);
        if (!taskId) {
            badRequest(res, 'Invalid task ID');
            return;
        }

        const missingFields = validateRequiredFields(req.body || {}, ['message']);
        if (missingFields) {
            badRequest(res, missingFields);
            return;
        }

        const userId = req.user?.id;
        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const { message } = req.body;

        const messageError = validateMaxLength(message, 'message', COMMENT_MAX_LENGTH);
        if (messageError) {
            badRequest(res, messageError);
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
            forbidden(res, 'You are not allowed to comment on this task');
            return;
        }

        const result = await db.transaction(async (tx) => {
            const newComment = await tx
                .insert(comments)
                .values({
                    taskId,
                    userId,
                    message,
                })
                .returning();

            await recordCommentEvent(tx, taskId, userId, newComment[0].id);

            return newComment;
        });

        const userResult = await db
            .select({
                id: users.id,
                name: users.name,
                avatarColor: users.avatarColor,
            })
            .from(users)
            .where(eq(users.id, userId));

        created(res, {
            message: 'Comment created successfully',
            comment: {
                ...result[0],
                userName: userResult[0]?.name || null,
                userAvatarColor: userResult[0]?.avatarColor || null,
            },
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const updateComment = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const commentId = validateID(req.params.commentId);
        if (!commentId) {
            badRequest(res, 'Invalid comment ID');
            return;
        }

        const userId = req.user?.id;
        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const missingFields = validateRequiredFields(req.body || {}, ['message']);
        if (missingFields) {
            badRequest(res, missingFields);
            return;
        }

        const { message } = req.body;

        if (!message) {
            badRequest(res, 'Message field is required');
            return;
        }

        const messageError = validateMaxLength(message, 'message', COMMENT_MAX_LENGTH);
        if (messageError) {
            badRequest(res, messageError);
            return;
        }

        const commentResult = await db.select().from(comments).where(eq(comments.id, commentId));

        const comment = commentResult[0];
        if (!comment) {
            notFound(res, 'Comment not found');
            return;
        }

        // Only the comment author can edit their own comment
        if (comment.userId !== userId) {
            forbidden(res, 'You can only edit your own comments');
            return;
        }

        if (message === comment.message) {
            badRequest(res, 'No change detected for message');
            return;
        }

        const now = new Date();

        const updatedComment = await db
            .update(comments)
            .set({ message, updatedAt: now })
            .where(eq(comments.id, commentId))
            .returning();

        const userResult = await db
            .select({
                id: users.id,
                name: users.name,
                avatarColor: users.avatarColor,
            })
            .from(users)
            .where(eq(users.id, userId));

        ok(res, {
            message: 'Comment updated successfully',
            comment: {
                ...updatedComment[0],
                userName: userResult[0]?.name || null,
                userAvatarColor: userResult[0]?.avatarColor || null,
            },
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const deleteComment = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const commentId = validateID(req.params.commentId);
        if (!commentId) {
            badRequest(res, 'Invalid comment ID');
            return;
        }

        const userId = req.user?.id;
        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const commentResult = await db.select().from(comments).where(eq(comments.id, commentId));

        const comment = commentResult[0];
        if (!comment) {
            notFound(res, 'Comment not found');
            return;
        }

        // Only the comment author can delete their own comment
        if (comment.userId !== userId) {
            forbidden(res, 'You can only delete your own comments');
            return;
        }

        await db.delete(comments).where(eq(comments.id, commentId));

        noContent(res);
    } catch (error) {
        internalServerError(res, error);
    }
};
