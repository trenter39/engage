import api from '../../api/axios';
import { type LoaderFunctionArgs } from 'react-router-dom';
import { type Workspace, type WorkspaceMember, type WorkspaceMemberRole } from '../../types/domain';

export type SettingsLoaderData = {
    workspaceId: string;
    workspace: Workspace | null;
    currentUserRole: WorkspaceMemberRole | null;
};

export const settingsLoader = async ({
    params,
}: LoaderFunctionArgs): Promise<SettingsLoaderData> => {
    const workspaceId = params.workspaceId ?? '';

    if (!workspaceId) {
        return {
            workspaceId: '',
            workspace: null,
            currentUserRole: null,
        };
    }

    try {
        const [workspaceResponse, membersResponse] = await Promise.all([
            api.get(`/workspaces/${workspaceId}`),
            api.get(`/workspaces/${workspaceId}/members`),
        ]);

        const storedUserRaw = localStorage.getItem('user');
        const storedUser = storedUserRaw ? JSON.parse(storedUserRaw) : null;
        const currentUserId = Number(storedUser?.id) || 0;

        const members = membersResponse.data?.users ?? [];
        const currentMember =
            (members as WorkspaceMember[]).find((member) => Number(member.id) === currentUserId) ??
            null;

        return {
            workspaceId,
            workspace: workspaceResponse.data?.workspace ?? null,
            currentUserRole: currentMember?.role ?? null,
        };
    } catch {
        return {
            workspaceId,
            workspace: null,
            currentUserRole: null,
        };
    }
};
