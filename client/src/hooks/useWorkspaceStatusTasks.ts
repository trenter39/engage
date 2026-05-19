import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import type { Task } from '../types/domain';

export type WorkspaceTaskStatus = 'open' | 'overdue';

export const useWorkspaceStatusTasks = (workspaceId: number | null, status: WorkspaceTaskStatus) => {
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
        } catch {
            toast.error('Error fetching tasks');
            setTasks([]);
        } finally {
            setIsLoading(false);
        }
    }, [status, workspaceId]);

    useEffect(() => {
        fetchTasks();
    }, [fetchTasks]);

    const handleTaskUpdated = useCallback((updatedTask: Task) => {
        setTasks((prev) => prev.map((task) => (task.id === updatedTask.id ? updatedTask : task)));
    }, []);

    const handleTaskDeleted = useCallback(async (taskId: number) => {
        try {
            await api.delete(`/tasks/${taskId}`);
            setTasks((prev) => prev.filter((task) => task.id !== taskId));
            toast.success('Task deleted');
        } catch {
            toast.error("Couldn't delete task");
        }
    }, []);

    return {
        tasks,
        isLoading,
        handleTaskUpdated,
        handleTaskDeleted,
        refreshTasks: fetchTasks,
    };
};

export default useWorkspaceStatusTasks;