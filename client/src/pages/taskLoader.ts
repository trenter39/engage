import { type LoaderFunctionArgs } from 'react-router-dom';
import api from '../api/axios';
import { type Project, type Task, type TaskEvent } from '../types/domain';
import { type WorkspaceAssigneeOption } from '../components/modals/task/taskModalOptions';

export type TaskLoaderData = {
    workspaceId: string;
    projectId: string;
    taskId: string;
    workspaceName: string;
    project: Project | null;
    task: Task | null;
    events: TaskEvent[];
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
            assignees: [],
        };
    }

    try {
        const [workspaceResponse, projectResponse, taskResponse, eventsResponse, assigneesResponse] = await Promise.all([
            api.get(`/workspaces/${workspaceId}`),
            api.get(`/projects/${projectId}`),
            api.get(`/tasks/${taskId}`),
            api.get(`/tasks/${taskId}/events`),
            api.get<{ users?: WorkspaceAssigneeOption[] }>(`/workspaces/${workspaceId}/members?view=assignee`),
        ]);

        return {
            workspaceId,
            projectId,
            taskId,
            workspaceName: workspaceResponse.data?.workspace?.name ?? 'Workspace',
            project: projectResponse.data?.project ?? null,
            task: taskResponse.data?.task ?? null,
            events: eventsResponse.data?.events ?? [],
            assignees: assigneesResponse.data?.users ?? [],
        };
    } catch {
        return {
            workspaceId,
            projectId,
            taskId,
            workspaceName: 'Workspace',
            project: null,
            task: null,
            events: [],
            assignees: [],
        };
    }
};
