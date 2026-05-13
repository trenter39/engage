import { useEffect, useState } from 'react';
import api from '../api/axios';
import { type WorkspaceMember } from '../types/domain';

export const useWorkspaceMembers = (workspaceId: number | null) => {
    const [members, setMembers] = useState<WorkspaceMember[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!workspaceId) {
            setIsLoading(false);
            return;
        }

        const fetchMembers = async () => {
            setIsLoading(true);
            try {
                const response = await api.get(`/workspaces/${workspaceId}/members?view=assignee`);
                console.log('Members API response:', response.data);
                setMembers(response.data.users || []);
            } catch (error) {
                console.error('Failed to fetch workspace members:', error);
                setMembers([]);
            } finally {
                setIsLoading(false);
            }
        };

        fetchMembers();
    }, [workspaceId]);

    return { members, isLoading };
};
