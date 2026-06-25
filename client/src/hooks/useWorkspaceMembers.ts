import api from '../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useEffect, useState } from 'react';

import { type WorkspaceMember } from '../types/domain';

export const useWorkspaceMembers = (workspaceId: number | null) => {
    const [members, setMembers] = useState<WorkspaceMember[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!workspaceId) {
            setMembers([]);
            setIsLoading(false);
            return;
        }

        let isActive = true;

        const fetchMembers = async () => {
            setIsLoading(true);
            try {
                const response = await api.get(`/workspaces/${workspaceId}/members?view=assignee`);
                if (!isActive) return;
                setMembers(response.data.users || []);
            } catch (error: unknown) {
                if (!isActive) return;
                const message = isAxiosError(error)
                    ? error?.response?.data?.error || 'Failed to load members'
                    : 'Failed to load members';
                toast.error(message);
                setMembers([]);
            } finally {
                if (isActive) {
                    setIsLoading(false);
                }
            }
        };

        fetchMembers();

        return () => {
            isActive = false;
        };
    }, [workspaceId]);

    return { members, isLoading };
};
