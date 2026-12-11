import api from '../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useCallback, useEffect, useState } from 'react';

import { type Task } from '../types/domain';

export type TaskType = 'assigned' | 'created';

export const useUserTasks = (
    workspaceId: number,
    taskType: TaskType,
    targetUserId?: number | null
) => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const isViewingAnotherMember = typeof targetUserId === 'number' && !Number.isNaN(targetUserId);

    const fetchTasks = useCallback(async () => {
        setIsLoading(true);
        setError(null);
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
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error?.response?.data?.error || 'Failed to load tasks'
                : 'Failed to load tasks';
            toast.error(message);
            setError(message);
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

    const handleTaskUpdated = (updatedTask: Task) => {
        setTasks((prev) => prev.map((task) => (task.id === updatedTask.id ? updatedTask : task)));
    };

    const handleTaskDeleted = async (taskId: number) => {
        await api.delete(`/tasks/${taskId}`);
        setTasks((prev) => prev.filter((task) => task.id !== taskId));
    };

    const handleTaskCreated = (newTask: Task) => {
        setTasks((prev) => [...prev, newTask]);
    };

    return {
        tasks,
        isLoading,
        error,
        handleTaskUpdated,
        handleTaskDeleted,
        handleTaskCreated,
        refetchTasks: fetchTasks,
    };
};
