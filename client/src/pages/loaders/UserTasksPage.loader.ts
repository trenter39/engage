import api from '../../api/axios';
import { type LoaderFunctionArgs } from 'react-router-dom';
import { type Project, type WorkspaceMember } from '../../types/domain';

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
        const [wsRes, projRes, membersRes] = await Promise.all([
            api.get(`/workspaces/${workspaceId}`),
            api.get(`/workspaces/${workspaceId}/projects`),
            api.get(`/workspaces/${workspaceId}/members`),
        ]);

        return {
            workspaceId,
            workspaceName: wsRes.data?.workspace?.name ?? 'Workspace',
            projects: projRes.data ?? [],
            members: membersRes.data?.users ?? [],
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
