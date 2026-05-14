import { useEffect, useState } from 'react';
import api from '../api/axios';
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
            } catch (error) {
                if (!isActive) return;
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
