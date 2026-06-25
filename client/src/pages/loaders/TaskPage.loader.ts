import api from '../../api/axios';
import { isAxiosError } from 'axios';
import { type LoaderFunctionArgs, redirect } from 'react-router-dom';

import { type Project, type Task, type TaskEvent, type Comment } from '../../types/domain';
import { type WorkspaceAssigneeOption } from '../../components/modals/task/taskModalOptions';

export type TaskLoaderData = {
    workspaceId: string;
    projectId: string;
    taskId: string;
    workspaceName: string;
    project: Project | null;
    task: Task | null;
    events: TaskEvent[];
    comments: Comment[];
    assignees: WorkspaceAssigneeOption[];
};

export const taskLoader = async ({ params }: LoaderFunctionArgs): Promise<TaskLoaderData> => {
    const workspaceId = params.workspaceId ?? '';
    const projectId = params.projectId ?? '';
    const taskId = params.taskId ?? '';

    if (!workspaceId || !projectId || !taskId) {
        return {
            workspaceId,
            projectId,
            taskId,
            workspaceName: 'Workspace',
            project: null,
            task: null,
            events: [],
            comments: [],
            assignees: [],
        };
    }

    try {
        const [
            workspaceResponse,
            projectResponse,
            taskResponse,
            eventsResponse,
            commentsResponse,
            assigneesResponse,
        ] = await Promise.all([
            api.get(`/workspaces/${workspaceId}`),
            api.get(`/projects/${projectId}`),
            api.get(`/tasks/${taskId}`),
            api.get(`/tasks/${taskId}/events`),
            api.get(`/tasks/${taskId}/comments`),
            api.get<{ users?: WorkspaceAssigneeOption[] }>(
                `/workspaces/${workspaceId}/members?view=assignee`
            ),
        ]);

        return {
            workspaceId,
            projectId,
            taskId,
            workspaceName: workspaceResponse.data?.workspace?.name ?? 'Workspace',
            project: projectResponse.data?.project ?? null,
            task: taskResponse.data?.task ?? null,
            events: eventsResponse.data?.events ?? [],
            comments: commentsResponse.data?.comments ?? [],
            assignees: assigneesResponse.data?.users ?? [],
        };
    } catch (error: unknown) {
        if (isAxiosError(error)) {
            const status = error?.response?.status;
            if (status === 404 || status === 403) {
                throw redirect(`/workspace/${workspaceId}/dashboard`);
            }
        }
        throw error;
    }
};
