import api from '../api/axios';
import toast from 'react-hot-toast';
import { useCallback, useEffect, useState } from 'react';
import { type DropResult } from '@hello-pangea/dnd';
import { type Project, type Task, type TaskStatus } from '../types/domain';

export const useProjectTasks = (projectId: number) => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [project, setProject] = useState<Project | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const fetchProject = useCallback(async () => {
        try {
            const response = await api.get(`/projects/${projectId}`);
            setProject(response.data.project ?? null);
        } catch (error) {
            console.error('Error fetching project');
        }
    }, [projectId]);

    const fetchTasks = useCallback(async () => {
        setIsLoading(true);
        try {
            const response = await api.get(`/projects/${projectId}/tasks`);
            setTasks(response.data);
        } catch (error) {
            toast.error('Error fetching tasks');
        } finally {
            setIsLoading(false);
        }
    }, [projectId]);

    useEffect(() => {
        setTasks([]);
        setIsLoading(true);
        fetchProject();
        fetchTasks();
    }, [fetchProject, fetchTasks]);

    const handleTaskCreated = useCallback(
        (newTask: Task) => {
            const enrichedTask: Task = {
                ...newTask,
                projectKeyPrefix: project?.keyPrefix,
            };

            setTasks((prev) => [...prev, enrichedTask]);
        },
        [project?.keyPrefix]
    );

    const handleTaskUpdated = useCallback(
        (updatedTask: Task) => {
            const enrichedTask: Task = {
                ...updatedTask,
                projectKeyPrefix: updatedTask.projectKeyPrefix || project?.keyPrefix,
            };

            setTasks((prev) => prev.map((task) => (task.id === enrichedTask.id ? enrichedTask : task)));
        },
        [project?.keyPrefix]
    );

    const handleTaskDeleted = useCallback(async (taskId: number) => {
        try {
            await api.delete(`/tasks/${taskId}`);
            setTasks((prev) => prev.filter((task) => task.id !== taskId));
            toast.success('Task deleted');
        } catch (error) {
            toast.error("Couldn't delete task");
        }
    }, []);

    const handleDragEnd = useCallback(
        async (result: DropResult) => {
            const { destination, source, draggableId } = result;

            if (!destination) return;
            if (destination.droppableId === source.droppableId && destination.index === source.index) return;

            const taskId = parseInt(draggableId);
            const newStatus = destination.droppableId as TaskStatus;

            const updatedTasks = tasks.map((task) => (task.id === taskId ? { ...task, status: newStatus } : task));
            setTasks(updatedTasks);

            try {
                await api.patch(`/tasks/${taskId}`, { status: newStatus });
            } catch (error) {
                toast.error("Couldn't save any changes");
                fetchTasks();
            }
        },
        [tasks, fetchTasks]
    );

    return {
        tasks,
        isLoading,
        handleTaskCreated,
        handleTaskUpdated,
        handleTaskDeleted,
        handleDragEnd,
    };
};