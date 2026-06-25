import api from '../../api/axios';
import { isAxiosError } from 'axios';
import { type LoaderFunctionArgs, redirect } from 'react-router-dom';

export type ProjectLoaderData = {
    workspaceId: string;
    projectId: string;
    workspaceName: string;
    projectName: string;
};

export const projectLoader = async ({ params }: LoaderFunctionArgs): Promise<ProjectLoaderData> => {
    const workspaceId = params.workspaceId ?? '';
    const projectId = params.projectId ?? '';

    if (!workspaceId || !projectId) {
        return {
            workspaceId,
            projectId,
            workspaceName: 'Workspace',
            projectName: 'Project',
        };
    }

    try {
        const [workspaceResponse, projectResponse] = await Promise.all([
            api.get(`/workspaces/${workspaceId}`),
            api.get(`/projects/${projectId}`),
        ]);

        return {
            workspaceId,
            projectId,
            workspaceName: workspaceResponse.data?.workspace?.name ?? 'Workspace',
            projectName: projectResponse.data?.project?.name ?? 'Project',
        };
    } catch (error: unknown) {
        if (isAxiosError(error)) {
            const status = error.response?.status;
            if (status === 404 || status === 403) {
                throw redirect(`/workspace/${workspaceId}/dashboard`);
            }
        }
        throw error;
    }
};
