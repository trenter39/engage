import { Response } from 'express';
import { sql, eq, and } from 'drizzle-orm';
import { db } from '../db/db';
import { tasks, projects, workspaceMembers } from '../db/schema';
import { AuthRequest } from '../middleware/auth.middleware';
import { validateID, validateRequiredFields } from '../utils/fieldValidator';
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

const resolveKeyPrefix = async (workspaceId: number, name: string, excludeProjectId?: number): Promise<string> => {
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
        const fallback = `${candidates[0].slice(0, Math.max(1, 4 - String(suffix).length))}${suffix}`.slice(0, 4);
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
            and(
                eq(workspaceMembers.workspaceId, workspaceId),
                eq(workspaceMembers.userId, userId)
            )
        );

    return membership.length > 0;
};

export const createProject = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const missingFields = validateRequiredFields(
            req.body || {},
            ['name', 'workspaceId']
        );
        if (missingFields) {
            badRequest(res, missingFields);
            return;
        }

        const { name, workspaceId } = req.body;
        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const hasAccess = await checkWorkspaceAccess(workspaceId, userId);
        if (!hasAccess) {
            forbidden(res, 'You are not allowed to this workspace');
            return;
        }

        const keyPrefix = await resolveKeyPrefix(workspaceId, name);

        const newProject = await db
            .insert(projects)
            .values({
                name,
                workspaceId,
                keyPrefix,
            }).returning();

        created(res, {
            message: 'Project successfully created',
            project: newProject[0]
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

        const projectResult = await db
            .select()
            .from(projects)
            .where(eq(projects.id, projectId));

        const project = projectResult[0];

        if (!project) {
            notFound(res, 'Project not found');
            return;
        }

        const hasAccess = await checkWorkspaceAccess(project.workspaceId, userId);

        if (!hasAccess) {
            forbidden(res, 'Access denied. You must be a workspace owner or member to view this project');
            return;
        }

        ok(res, {
            project: project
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

        const missingFields = validateRequiredFields(
            req.body || {},
            ['name']
        );
        if (missingFields) {
            badRequest(res, missingFields);
            return;
        }

        const { name } = req.body;
        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const projectResult = await db
            .select()
            .from(projects)
            .where(eq(projects.id, projectId));

        const project = projectResult[0];
        if (!project) {
            notFound(res, 'Project not found');
            return;
        }

        const hasAccess = await checkWorkspaceAccess(project.workspaceId, userId);
        if (!hasAccess) {
            forbidden(res, 'You are not allowed to edit this project');
            return;
        }

        const nextKeyPrefix = name !== project.name
            ? await resolveKeyPrefix(project.workspaceId, name, projectId)
            : project.keyPrefix;

        const updatedProject = await db
            .update(projects)
            .set({
                name,
                keyPrefix: nextKeyPrefix,
            })
            .where(eq(projects.id, projectId)).returning();

        ok(res, {
            message: 'Project updated',
            project: updatedProject[0]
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

        const projectResult = await db
            .select()
            .from(projects)
            .where(eq(projects.id, projectId));

        const project = projectResult[0];
        if (!project) {
            notFound(res, 'Project not found');
            return;
        }

        const hasAccess = await checkWorkspaceAccess(project.workspaceId, userId);
        if (!hasAccess) {
            forbidden(res, 'You are not allowed to delete this project');
            return;
        }

        await db
            .delete(tasks)
            .where(eq(tasks.projectId, projectId));
        await db
            .delete(projects)
            .where(eq(projects.id, projectId));

        noContent(res);
    } catch (error) {
        internalServerError(res, error);
    }
};

export const getWorkspaceProjects = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const workspaceId = validateID(req.params.workspaceId);
        if (!workspaceId) {
            badRequest(res, 'Invalid workspace ID');
            return;
        }

        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const hasAccess = await checkWorkspaceAccess(workspaceId, userId);
        if (!hasAccess) {
            forbidden(res, 'You are not allowed to this workspace');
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
        const workspaceId = validateID(req.params.workspaceId);
        if (!workspaceId) {
            badRequest(res, 'Invalid workspace ID');
            return;
        }

        const userId = req.user?.id;

        if (!userId) {
            unauthorized(res, 'Not authorized');
            return;
        }

        const hasAccess = await checkWorkspaceAccess(workspaceId, userId);
        if (!hasAccess) {
            forbidden(res, 'You are not allowed to this workspace');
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