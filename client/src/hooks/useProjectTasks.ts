import api from '../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useCallback, useEffect, useState } from 'react';
import { type DropResult } from '@hello-pangea/dnd';

import { type TaskGroupBy } from '../types/taskDisplay';
import { type WorkspaceMember } from '../types/domain';
import type { Project, Task, TaskStatus, TaskPriority } from '../types/domain';

export const useProjectTasks = (projectId: number) => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [project, setProject] = useState<Project | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const fetchProject = useCallback(async () => {
        try {
            const response = await api.get(`/projects/${projectId}`);
            setProject(response.data.project ?? null);
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error?.response?.data?.error || 'Failed to load project'
                : 'Failed to load project';
            toast.error(message);
        }
    }, [projectId]);

    const fetchTasks = useCallback(async () => {
        setIsLoading(true);
        try {
            const response = await api.get(`/projects/${projectId}/tasks`);
            setTasks(response.data);
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error?.response?.data?.error || 'Failed to load tasks'
                : 'Failed to load tasks';
            toast.error(message);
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

            setTasks((prev) =>
                prev.map((task) => (task.id === enrichedTask.id ? enrichedTask : task))
            );
        },
        [project?.keyPrefix]
    );

    const handleTaskDeleted = useCallback(async (taskId: number) => {
        await api.delete(`/tasks/${taskId}`);
        setTasks((prev) => prev.filter((task) => task.id !== taskId));
    }, []);

    const createDragEndHandler = useCallback(
        (groupBy: TaskGroupBy, members?: WorkspaceMember[]) => async (result: DropResult) => {
            const { destination, source, draggableId } = result;

            if (!destination) return;
            if (
                destination.droppableId === source.droppableId &&
                destination.index === source.index
            )
                return;

            const taskId = parseInt(draggableId);
            const updatePayload: Partial<Task> = {};

            if (groupBy === 'status') {
                updatePayload.status = destination.droppableId as TaskStatus;
            } else if (groupBy === 'priority') {
                const priorityValue = destination.droppableId.split(':')[1] as TaskPriority;
                updatePayload.priority = priorityValue;
            } else if (groupBy === 'assignee') {
                // Parse assignee ID from droppableId (format: "assignee:123" or "assignee:unassigned")
                const assigneePart = destination.droppableId.split(':')[1];
                const newAssigneeId = assigneePart === 'unassigned' ? null : parseInt(assigneePart);
                updatePayload.assigneeId = newAssigneeId;

                // Look up the assignee name from members list
                if (newAssigneeId && members) {
                    const assignee = members.find((m) => m.id === newAssigneeId);
                    if (assignee) {
                        updatePayload.assigneeName = assignee.name;
                        updatePayload.assigneeAvatarColor = assignee.avatarColor;
                    }
                } else {
                    updatePayload.assigneeName = null;
                    updatePayload.assigneeAvatarColor = null;
                }
            }

            const updatedTasks = tasks.map((task) =>
                task.id === taskId ? { ...task, ...updatePayload } : task
            );
            setTasks(updatedTasks);

            try {
                await api.patch(`/tasks/${taskId}`, updatePayload);
            } catch (error: unknown) {
                const message = isAxiosError(error)
                    ? error?.response?.data?.error || 'Failed to save any changes'
                    : 'Failed to save any changes';
                toast.error(message);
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
        createDragEndHandler,
    };
};
