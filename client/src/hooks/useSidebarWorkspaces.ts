import api from '../api/axios';
import toast from 'react-hot-toast';
import { useState, useEffect } from 'react';
import { type WorkspaceOption, type WorkspaceMemberRole } from '../types/domain';

const LAST_WORKSPACE_ID_KEY = 'lastWorkspaceId';

const getStoredWorkspaceId = () => {
    const stored = localStorage.getItem(LAST_WORKSPACE_ID_KEY);
    if (!stored) return null;
    const parsed = Number(stored);
    return Number.isNaN(parsed) ? null : parsed;
};

export const useSidebarWorkspaces = (initialWorkspaceId?: number) => {
    const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
    const [activeWorkspaceId, setActiveWorkspaceId] = useState<number | null>(
        initialWorkspaceId || getStoredWorkspaceId()
    );
    const [activeWorkspaceMemberRole, setActiveWorkspaceMemberRole] = useState<WorkspaceMemberRole | null>(null);
    const [isActiveWorkspaceAdminOrOwner, setIsActiveWorkspaceAdminOrOwner] = useState(false);

    // Fetch workspaces on mount
    useEffect(() => {
        fetchWorkspaces();
    }, []);

    const fetchWorkspaces = async () => {
        try {
            const response = await api.get('/workspaces');
            setWorkspaces(response.data);

            // Validate active workspace still exists
            if (
                activeWorkspaceId &&
                !response.data.some((workspace: WorkspaceOption) => workspace.id === activeWorkspaceId)
            ) {
                setActiveWorkspaceId(null);
                localStorage.removeItem(LAST_WORKSPACE_ID_KEY);
            }
        } catch (error) {
            console.error('Error fetching workspaces:', error);
            toast.error("Couldn't fetch workspaces");
        }
    };

    const handleSelectWorkspace = (id: number) => {
        setActiveWorkspaceId(id);
        localStorage.setItem(LAST_WORKSPACE_ID_KEY, String(id));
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

                const current = (members as any[]).find((m) => Number(m.id) === currentUserId);
                const role = current?.role ?? null;
                setActiveWorkspaceMemberRole(role);
                setIsActiveWorkspaceAdminOrOwner(role === 'admin' || role === 'owner');
            } catch (err) {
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
