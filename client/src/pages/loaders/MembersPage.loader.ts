import api from '../../api/axios';
import { type LoaderFunctionArgs } from 'react-router-dom';

import { type WorkspaceMember } from '../../types/domain';

export type MembersLoaderData = {
    workspaceId: string;
    workspaceName: string;
    members: WorkspaceMember[];
};

export const membersLoader = async ({ params }: LoaderFunctionArgs): Promise<MembersLoaderData> => {
    const workspaceId = params.workspaceId ?? '';

    if (!workspaceId) {
        return {
            workspaceId: '',
            workspaceName: 'Workspace',
            members: [],
        };
    }

    try {
        const [workspaceResponse, membersResponse] = await Promise.all([
            api.get(`/workspaces/${workspaceId}`),
            api.get(`/workspaces/${workspaceId}/members`),
        ]);

        return {
            workspaceId,
            workspaceName: workspaceResponse.data?.workspace?.name ?? 'Workspace',
            members: membersResponse.data?.users ?? [],
        };
    } catch {
        return {
            workspaceId,
            workspaceName: 'Workspace',
            members: [],
        };
    }
};
