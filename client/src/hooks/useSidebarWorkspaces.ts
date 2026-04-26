import api from '../api/axios';
import toast from 'react-hot-toast';
import { useState, useEffect } from 'react';
import { type WorkspaceOption } from '../types/domain';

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
        setActiveWorkspaceId: handleSelectWorkspace,
        fetchWorkspaces,
        addWorkspace,
    };
};
