import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import type { Task } from '../types/domain';

export type TaskType = 'assigned' | 'created';

export const useUserTasks = (workspaceId: number, taskType: TaskType) => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchTasks = useCallback(async () => {
        setIsLoading(true);
        try {
            const response = await api.get(`/users/me/tasks`, {
                params: {
                    workspaceId,
                    type: taskType,
                },
            });
            setTasks(response.data);
        } catch (error) {
            toast.error('Error fetching tasks');
            setTasks([]);
        } finally {
            setIsLoading(false);
        }
    }, [workspaceId, taskType]);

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
    };
};
