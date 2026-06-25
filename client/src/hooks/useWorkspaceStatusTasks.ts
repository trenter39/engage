import api from '../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useCallback, useEffect, useState } from 'react';

import { type Task } from '../types/domain';

export type WorkspaceTaskStatus = 'open' | 'overdue';

export const useWorkspaceStatusTasks = (
    workspaceId: number | null,
    status: WorkspaceTaskStatus
) => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchTasks = useCallback(async () => {
        if (!workspaceId) {
            setTasks([]);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        try {
            const response = await api.get(`/workspaces/${workspaceId}/tasks`, {
                params: { status },
            });
            setTasks(response.data ?? []);
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error?.response?.data?.error || 'Failed to load tasks'
                : 'Failed to load tasks';
            toast.error(message);
            setTasks([]);
        } finally {
            setIsLoading(false);
        }
    }, [status, workspaceId]);

    useEffect(() => {
        fetchTasks();
    }, [fetchTasks]);

    const handleTaskUpdated = (updatedTask: Task) => {
        setTasks((prev) => prev.map((task) => (task.id === updatedTask.id ? updatedTask : task)));
    };

    const handleTaskDeleted = async (taskId: number) => {
        await api.delete(`/tasks/${taskId}`);
        setTasks((prev) => prev.filter((task) => task.id !== taskId));
    };

    return {
        tasks,
        isLoading,
        handleTaskUpdated,
        handleTaskDeleted,
        refreshTasks: fetchTasks,
    };
};

export default useWorkspaceStatusTasks;
