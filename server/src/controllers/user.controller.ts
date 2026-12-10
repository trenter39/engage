import bcrypt from 'bcrypt';
import { Response } from 'express';
import { db } from '../db/db';
import { projects, tasks, users, workspaces, workspaceMembers } from '../db/schema';
import { and, eq, inArray, ne } from 'drizzle-orm';
import { AuthRequest } from '../middleware/auth.middleware';
import {
    ok,
    badRequest,
    unauthorized,
    notFound,
    internalServerError,
} from '../utils/httpResponses';
import {
    validateID,
    validateEmail,
    validateMaxLength,
    validateMinLength,
    validateName,
    validateRequiredFields,
} from '../utils/fieldValidator';
import { AVATAR_COLORS, isAvatarColor } from '../utils/avatarColors';

const excludePassword = (user: any) => {
    const { passwordHash, ...userWithoutPassword } = user;
    return userWithoutPassword;
};

export const getCurrentUser = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);

        if (!user) {
            notFound(res, 'User not found');
            return;
        }

        ok(res, excludePassword(user));
    } catch (error) {
        internalServerError(res, error);
    }
};

export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const missingFields = validateRequiredFields(req.body || {}, ['name']);
        if (missingFields) {
            badRequest(res, missingFields);
            return;
        }

        const userId = req.user?.id;
        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }
        const { name, email, avatarColor } = req.body;
        let normalizedEmail = email;

        const nameError = validateMaxLength(name, 'name', 100);
        if (nameError) {
            badRequest(res, nameError);
            return;
        }

        const normalizedName = name.trim();
        const nameFormatError = validateName(normalizedName);
        if (nameFormatError) {
            badRequest(res, nameFormatError);
            return;
        }

        if (avatarColor !== undefined && !isAvatarColor(avatarColor)) {
            badRequest(res, `avatarColor must be one of: ${AVATAR_COLORS.join(', ')}`);
            return;
        }

        if (email !== undefined) {
            const emailLengthError = validateMaxLength(email, 'email', 255);
            if (emailLengthError) {
                badRequest(res, emailLengthError);
                return;
            }

            if (typeof email !== 'string' || !email.trim()) {
                badRequest(res, "Field 'email' must be a valid email address");
                return;
            }

            const emailError = validateEmail(email);
            if (emailError) {
                badRequest(res, emailError);
                return;
            }

            normalizedEmail = email.trim();

            const [existingUser] = await db
                .select({ id: users.id })
                .from(users)
                .where(and(eq(users.email, normalizedEmail), ne(users.id, userId)))
                .limit(1);

            if (existingUser) {
                badRequest(res, 'Email is already in use');
                return;
            }
        }

        const [updatedUser] = await db
            .update(users)
            .set({
                name: normalizedName,
                email: normalizedEmail,
                ...(avatarColor !== undefined ? { avatarColor } : {}),
            })
            .where(eq(users.id, userId))
            .returning();

        ok(res, excludePassword(updatedUser));
    } catch (error) {
        internalServerError(res, error);
    }
};

export const updatePassword = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const missingFields = validateRequiredFields(req.body || {}, [
            'oldPassword',
            'newPassword',
        ]);
        if (missingFields) {
            badRequest(res, missingFields);
            return;
        }

        const userId = req.user?.id;
        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }
        const { oldPassword, newPassword } = req.body;

        const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
        if (!user) {
            notFound(res, 'User not found');
            return;
        }

        const oldPasswordLengthError = validateMinLength(oldPassword, 'oldPassword', 8);
        if (oldPasswordLengthError) {
            badRequest(res, oldPasswordLengthError);
            return;
        }

        const newPasswordLengthError = validateMinLength(newPassword, 'newPassword', 8);
        if (newPasswordLengthError) {
            badRequest(res, newPasswordLengthError);
            return;
        }

        const isMatch = await bcrypt.compare(oldPassword, user.passwordHash);
        if (!isMatch) {
            badRequest(res, 'Invalid current password');
            return;
        }

        const saltRounds = 10;
        const newHash = await bcrypt.hash(newPassword, saltRounds);

        await db.update(users).set({ passwordHash: newHash }).where(eq(users.id, userId));

        ok(res, { message: 'Password updated successfully' });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const deleteAccount = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const missingFields = validateRequiredFields(req.body || {}, ['password']);
        if (missingFields) {
            badRequest(res, missingFields);
            return;
        }

        const userId = req.user?.id;
        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const { password } = req.body;

        const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
        if (!user) {
            notFound(res, 'User not found');
            return;
        }

        const passwordLengthError = validateMinLength(password, 'password', 8);
        if (passwordLengthError) {
            badRequest(res, passwordLengthError);
            return;
        }

        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) {
            badRequest(res, 'Invalid password');
            return;
        }

        await db.transaction(async (tx) => {
            const ownedWorkspaces = await tx
                .select({ id: workspaces.id })
                .from(workspaces)
                .where(eq(workspaces.ownerId, userId));

            const ownedWorkspaceIds = ownedWorkspaces.map((workspace) => workspace.id);

            if (ownedWorkspaceIds.length > 0) {
                const ownedProjects = await tx
                    .select({ id: projects.id })
                    .from(projects)
                    .where(inArray(projects.workspaceId, ownedWorkspaceIds));

                const ownedProjectIds = ownedProjects.map((project) => project.id);

                if (ownedProjectIds.length > 0) {
                    await tx.delete(tasks).where(inArray(tasks.projectId, ownedProjectIds));
                }

                await tx.delete(projects).where(inArray(projects.workspaceId, ownedWorkspaceIds));
                await tx
                    .delete(workspaceMembers)
                    .where(inArray(workspaceMembers.workspaceId, ownedWorkspaceIds));
                await tx.delete(workspaces).where(inArray(workspaces.id, ownedWorkspaceIds));
            }

            await tx.delete(workspaceMembers).where(eq(workspaceMembers.userId, userId));
            await tx.delete(tasks).where(eq(tasks.assigneeId, userId));
            await tx.delete(users).where(eq(users.id, userId));
        });

        res.clearCookie('token');

        ok(res, { message: 'Account deleted successfully' });
    } catch (error) {
        internalServerError(res, error);
    }
};

const selectMemberTasks = async (
    workspaceId: number,
    targetUserId: number,
    type: 'assigned' | 'created'
) => {
    const selectFields = {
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
        createdById: tasks.createdById,
        workspaceId: tasks.workspaceId,
        taskNumber: tasks.taskNumber,
        projectName: projects.name,
        projectKeyPrefix: projects.keyPrefix,
    };

    if (type === 'assigned') {
        return db
            .select(selectFields)
            .from(tasks)
            .innerJoin(projects, eq(tasks.projectId, projects.id))
            .leftJoin(users, eq(tasks.assigneeId, users.id))
            .where(and(eq(tasks.workspaceId, workspaceId), eq(tasks.assigneeId, targetUserId)));
    }

    return db
        .select(selectFields)
        .from(tasks)
        .innerJoin(projects, eq(tasks.projectId, projects.id))
        .leftJoin(users, eq(tasks.assigneeId, users.id))
        .where(and(eq(tasks.workspaceId, workspaceId), eq(tasks.createdById, targetUserId)));
};

export const getUserTasks = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const { workspaceId, type } = req.query;

        if (!workspaceId) {
            badRequest(res, 'workspaceId query parameter is required');
            return;
        }

        if (type !== 'assigned' && type !== 'created') {
            badRequest(res, 'type must be either "assigned" or "created"');
            return;
        }

        const parsedWorkspaceId = validateID(workspaceId);
        if (!parsedWorkspaceId) {
            badRequest(res, 'Invalid workspaceId');
            return;
        }

        const membership = await db
            .select()
            .from(workspaceMembers)
            .where(
                and(
                    eq(workspaceMembers.workspaceId, parsedWorkspaceId),
                    eq(workspaceMembers.userId, userId)
                )
            );

        if (membership.length === 0) {
            unauthorized(res, 'You are not a member of this workspace');
            return;
        }

        const userTasks = await selectMemberTasks(parsedWorkspaceId, userId, type);

        ok(res, userTasks);
    } catch (error) {
        internalServerError(res, error);
    }
};

export const getWorkspaceMemberTasks = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const currentUserId = req.user?.id;
        if (!currentUserId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const workspaceId = validateID(req.params.id);
        const targetUserId = validateID(req.params.userId);
        const { type } = req.query;

        if (!workspaceId) {
            badRequest(res, 'Invalid workspace ID');
            return;
        }

        if (!targetUserId) {
            badRequest(res, 'Invalid user ID');
            return;
        }

        if (type !== 'assigned' && type !== 'created') {
            badRequest(res, 'type must be either "assigned" or "created"');
            return;
        }

        const currentUserMembership = await db
            .select({ id: workspaceMembers.id })
            .from(workspaceMembers)
            .where(
                and(
                    eq(workspaceMembers.workspaceId, workspaceId),
                    eq(workspaceMembers.userId, currentUserId)
                )
            )
            .limit(1);

        if (currentUserMembership.length === 0) {
            unauthorized(res, 'You are not a member of this workspace');
            return;
        }

        const targetUserMembership = await db
            .select({ id: workspaceMembers.id })
            .from(workspaceMembers)
            .where(
                and(
                    eq(workspaceMembers.workspaceId, workspaceId),
                    eq(workspaceMembers.userId, targetUserId)
                )
            )
            .limit(1);

        if (targetUserMembership.length === 0) {
            notFound(res, 'Member not found');
            return;
        }

        const userTasks = await selectMemberTasks(workspaceId, targetUserId, type);

        ok(res, userTasks);
    } catch (error) {
        internalServerError(res, error);
    }
};
