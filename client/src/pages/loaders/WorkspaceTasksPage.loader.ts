import api from '../../api/axios';
import { type LoaderFunctionArgs } from 'react-router-dom';

import type { Project } from '../../types/domain';

export type WorkspaceTasksLoaderData = {
    workspaceId: string;
    workspaceName: string;
    projects: Project[];
};

export const workspaceTasksLoader = async ({
    params,
}: LoaderFunctionArgs): Promise<WorkspaceTasksLoaderData> => {
    const workspaceId = params.workspaceId ?? '';

    if (!workspaceId) {
        return {
            workspaceId,
            workspaceName: 'Workspace',
            projects: [],
        };
    }

    try {
        const [workspaceResponse, projectsResponse] = await Promise.all([
            api.get(`/workspaces/${workspaceId}`),
            api.get(`/workspaces/${workspaceId}/projects`),
        ]);

        return {
            workspaceId,
            workspaceName: workspaceResponse.data?.workspace?.name ?? 'Workspace',
            projects: projectsResponse.data ?? [],
        };
    } catch {
        return {
            workspaceId,
            workspaceName: 'Workspace',
            projects: [],
        };
    }
};
