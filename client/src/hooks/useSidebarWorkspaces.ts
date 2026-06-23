import api from '../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useState, useEffect, useCallback, useRef } from 'react';
import {
    type WorkspaceOption,
    type WorkspaceMember,
    type WorkspaceMemberRole,
} from '../types/domain';
import {
    clearStoredWorkspaceId,
    getStoredUserId,
    getStoredWorkspaceId,
    setStoredWorkspaceId,
} from '../utils/workspaceStorage';

export const useSidebarWorkspaces = (initialWorkspaceId?: number) => {
    const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
    const [activeWorkspaceId, setActiveWorkspaceId] = useState<number | null>(
        initialWorkspaceId || getStoredWorkspaceId()
    );
    const [activeWorkspaceMemberRole, setActiveWorkspaceMemberRole] =
        useState<WorkspaceMemberRole | null>(null);
    const [isActiveWorkspaceAdminOrOwner, setIsActiveWorkspaceAdminOrOwner] = useState(false);

    const activeWorkspaceIdRef = useRef(activeWorkspaceId);
    useEffect(() => {
        activeWorkspaceIdRef.current = activeWorkspaceId;
    }, [activeWorkspaceId]);

    const fetchWorkspaces = useCallback(async () => {
        try {
            const response = await api.get('/workspaces');
            setWorkspaces(response.data);

            const currentActiveId = activeWorkspaceIdRef.current;

            // Validate active workspace still exists
            if (
                currentActiveId &&
                !response.data.some(
                    (workspace: WorkspaceOption) => workspace.id === currentActiveId
                )
            ) {
                setActiveWorkspaceId(null);
                clearStoredWorkspaceId(getStoredUserId());
            }
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error?.response?.data?.error || 'Failed to load workspaces'
                : 'Failed to load workspaces';
            toast.error(message);
        }
    }, []);

    // Fetch workspaces on mount
    useEffect(() => {
        fetchWorkspaces();
    }, [fetchWorkspaces]);

    const handleSelectWorkspace = (id: number) => {
        setActiveWorkspaceId(id);
        setStoredWorkspaceId(id);
    };

    useEffect(() => {
        const resolveRole = async () => {
            if (!activeWorkspaceId) {
                setActiveWorkspaceMemberRole(null);
                setIsActiveWorkspaceAdminOrOwner(false);
                return;
            }

            try {
                const response = await api.get(`/workspaces/${activeWorkspaceId}/members`);
                const members = response.data?.users ?? response.data ?? [];

                const storedUserRaw = localStorage.getItem('user');
                const storedUser = storedUserRaw ? JSON.parse(storedUserRaw) : null;
                const currentUserId = Number(storedUser?.id) || 0;

                const current = (members as WorkspaceMember[]).find(
                    (m) => Number(m.id) === currentUserId
                );
                const role = current?.role ?? null;
                setActiveWorkspaceMemberRole(role);
                setIsActiveWorkspaceAdminOrOwner(role === 'admin' || role === 'owner');
            } catch {
                setActiveWorkspaceMemberRole(null);
                setIsActiveWorkspaceAdminOrOwner(false);
            }
        };

        resolveRole();
    }, [activeWorkspaceId]);

    const addWorkspace = (workspace: WorkspaceOption) => {
        if (!workspaces.some((w) => w.id === workspace.id)) {
            setWorkspaces((prev) => [...prev, workspace]);
        }
    };

    const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId);

    return {
        workspaces,
        activeWorkspaceId,
        activeWorkspace,
        activeWorkspaceMemberRole,
        isActiveWorkspaceAdminOrOwner,
        setActiveWorkspaceId: handleSelectWorkspace,
        fetchWorkspaces,
        addWorkspace,
    };
};
