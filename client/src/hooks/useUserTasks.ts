import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import type { Task } from '../types/domain';

export type TaskType = 'assigned' | 'created';

export const useUserTasks = (workspaceId: number, taskType: TaskType, targetUserId?: number | null) => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const isViewingAnotherMember = typeof targetUserId === 'number' && !Number.isNaN(targetUserId);

    const fetchTasks = useCallback(async () => {
        setIsLoading(true);
        try {
            const endpoint = isViewingAnotherMember
                ? `/workspaces/${workspaceId}/members/${targetUserId}/tasks`
                : `/users/me/tasks`;

            const response = await api.get(endpoint, {
                params: {
                    type: taskType,
                    ...(isViewingAnotherMember ? {} : { workspaceId }),
                },
            });
            setTasks(response.data);
        } catch (error) {
            toast.error('Error fetching tasks');
            setTasks([]);
        } finally {
            setIsLoading(false);
        }
    }, [isViewingAnotherMember, targetUserId, workspaceId, taskType]);

    useEffect(() => {
        if (workspaceId && taskType) {
            fetchTasks();
        }
    }, [workspaceId, taskType, fetchTasks]);

    const handleTaskUpdated = useCallback((updatedTask: Task) => {
        setTasks((prev) => prev.map((task) => (task.id === updatedTask.id ? updatedTask : task)));
    }, []);

    const handleTaskDeleted = useCallback(async (taskId: number) => {
        try {
            await api.delete(`/tasks/${taskId}`);
            setTasks((prev) => prev.filter((task) => task.id !== taskId));
            toast.success('Task deleted');
        } catch (error) {
            toast.error("Couldn't delete task");
        }
    }, []);

    const handleTaskCreated = useCallback((newTask: Task) => {
        setTasks((prev) => [...prev, newTask]);
    }, []);

    return {
        tasks,
        isLoading,
        handleTaskUpdated,
        handleTaskDeleted,
        handleTaskCreated,
        refetchTasks: fetchTasks,
    };
};
