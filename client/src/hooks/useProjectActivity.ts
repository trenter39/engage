import api from '../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useEffect, useState } from 'react';
import { type TaskEvent, type Comment } from '../types/domain';

interface ProjectActivityData {
    events: (TaskEvent & { taskKey: string; taskTitle: string })[];
    comments: (Comment & { taskKey: string; taskTitle: string })[];
}

export const useProjectActivity = (projectId: number) => {
    const [data, setData] = useState<ProjectActivityData>({
        events: [],
        comments: [],
    });
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!projectId) {
            setIsLoading(false);
            return;
        }

        const fetchActivity = async () => {
            setIsLoading(true);
            try {
                const response = await api.get(`/projects/${projectId}/activity`);
                setData({
                    events: response.data.events || [],
                    comments: response.data.comments || [],
                });
            } catch (error) {
                const message = isAxiosError(error)
                    ? error?.response?.data?.error || 'Failed to load project activity'
                    : 'Failed to load project activity';
                toast.error(message);
                setData({
                    events: [],
                    comments: [],
                });
            } finally {
                setIsLoading(false);
            }
        };

        fetchActivity();
    }, [projectId]);

    return { ...data, isLoading };
};
