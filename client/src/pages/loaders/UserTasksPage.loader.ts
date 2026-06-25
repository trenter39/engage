import api from '../../api/axios';
import { type LoaderFunctionArgs } from 'react-router-dom';

import type { Project, WorkspaceMember } from '../../types/domain';

export type UserTasksLoaderData = {
    workspaceId: string;
    workspaceName: string;
    projects: Project[];
    members: WorkspaceMember[];
};

export const userTasksLoader = async ({
    params,
}: LoaderFunctionArgs): Promise<UserTasksLoaderData> => {
    const workspaceId = params.workspaceId ?? '';

    if (!workspaceId) {
        return {
            workspaceId,
            workspaceName: 'Workspace',
            projects: [],
            members: [],
        };
    }

    try {
        const [workspaceResponse, projectResponse, membersResponse] = await Promise.all([
            api.get(`/workspaces/${workspaceId}`),
            api.get(`/workspaces/${workspaceId}/projects`),
            api.get(`/workspaces/${workspaceId}/members`),
        ]);

        return {
            workspaceId,
            workspaceName: workspaceResponse.data?.workspace?.name ?? 'Workspace',
            projects: projectResponse.data ?? [],
            members: membersResponse.data?.users ?? [],
        };
    } catch {
        return {
            workspaceId,
            workspaceName: 'Workspace',
            projects: [],
            members: [],
        };
    }
};
