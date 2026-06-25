import api from '../../api/axios';

import { type LoaderFunctionArgs } from 'react-router-dom';
import { type Project } from '../../types/domain';

export type MyTasksLoaderData = {
    workspaceId: string;
    workspaceName: string;
    projects: Project[];
};

export const myTasksLoader = async ({ params }: LoaderFunctionArgs): Promise<MyTasksLoaderData> => {
    const workspaceId = params.workspaceId ?? '';

    if (!workspaceId) {
        return {
            workspaceId,
            workspaceName: 'Workspace',
            projects: [],
        };
    }

    try {
        const [workspaceResponse, projectResponse] = await Promise.all([
            api.get(`/workspaces/${workspaceId}`),
            api.get(`/workspaces/${workspaceId}/projects`),
        ]);

        return {
            workspaceId,
            workspaceName: workspaceResponse.data?.workspace?.name ?? 'Workspace',
            projects: projectResponse.data ?? [],
        };
    } catch {
        return {
            workspaceId,
            workspaceName: 'Workspace',
            projects: [],
        };
    }
};
