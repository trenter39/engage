import api from '../api/axios';
import toast from 'react-hot-toast';
import { useState } from 'react';

import { WORKSPACES_UPDATED_EVENT } from '../constants/events';

import { type Workspace } from '../types/domain';

interface UseWorkspaceActionsProps {
    workspace: Workspace;
    onRefresh: () => void;
}

export const useWorkspaceActions = ({ workspace, onRefresh }: UseWorkspaceActionsProps) => {
    const [isDeleting, setIsDeleting] = useState(false);
    const [isLeaving, setIsLeaving] = useState(false);

    const deleteWorkspace = async () => {
        setIsDeleting(true);
        try {
            await api.delete(`/workspaces/${workspace.id}`);
            toast.success('Workspace deleted successfully');
            onRefresh();
            window.dispatchEvent(new Event(WORKSPACES_UPDATED_EVENT));
        } catch {
            toast.error('Failed to delete workspace');
        } finally {
            setIsDeleting(false);
        }
    };

    const leaveWorkspace = async () => {
        setIsLeaving(true);
        try {
            await api.post(`/workspaces/${workspace.id}/leave`);
            toast.success('You left the workspace successfully');
            onRefresh();
            window.dispatchEvent(new Event(WORKSPACES_UPDATED_EVENT));
        } catch (error: unknown) {
            // ???
            const err = error as { response?: { status?: number; data?: { message?: string } } };
            if (err?.response?.status === 404 || err?.response?.status === 405) {
                try {
                    await api.post(`/workspaces/leave/${workspace.id}`);
                    toast.success('You left the workspace successfully');
                    onRefresh();
                    window.dispatchEvent(new Event(WORKSPACES_UPDATED_EVENT));
                    return;
                } catch {
                    toast.error('Failed to leave workspace');
                    return;
                }
            }
            toast.error(err?.response?.data?.message || 'Failed to leave workspace');
        } finally {
            setIsLeaving(false);
        }
    };

    return {
        deleteWorkspace,
        leaveWorkspace,
        isDeleting,
        isLeaving,
    };
};
