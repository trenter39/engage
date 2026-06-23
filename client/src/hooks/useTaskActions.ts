import api from '../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { type Task } from '../types/domain';
import {
    STATUS_OPTIONS,
    PRIORITY_OPTIONS,
    type WorkspaceAssigneeOption,
} from '../components/modals/task/taskModalOptions';
import { getNameInitials } from '../utils/nameUtils';
import { PRIORITY_STYLES } from '../constants/styles';

export type TaskFieldUpdatePayload = {
    status?: 'todo' | 'in_progress' | 'done';
    priority?: 'none' | 'low' | 'medium' | 'high';
    assigneeId?: number | null;
    dueDate?: string | null;
};

export type OpenMenu = 'status' | 'priority' | 'assignee' | 'dueDate' | 'actions' | null;

interface UseTaskActionsProps {
    task: Task;
    workspaceId: number | null;
    projectId?: number;
    assignees: WorkspaceAssigneeOption[];
    isAssigneesLoading: boolean;
    onUpdated: (updatedTask: Task) => void;
    onDeleted: (taskId: number) => void;
}

export const useTaskActions = ({
    task,
    workspaceId,
    projectId,
    assignees,
    isAssigneesLoading,
    onUpdated,
    onDeleted,
}: UseTaskActionsProps) => {
    const navigate = useNavigate();

    const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
    const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

    const [isUpdatingField, setIsUpdatingField] = useState(false);

    const dateFormatter = useMemo(
        () => new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit' }),
        []
    );
    const dueDateOptionFormatter = useMemo(
        () =>
            new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        []
    );

    const statusOption =
        STATUS_OPTIONS.find((option) => option.value === task.status) ?? STATUS_OPTIONS[0];
    const priorityOption =
        PRIORITY_OPTIONS.find((option) => option.value === task.priority) ?? PRIORITY_OPTIONS[0];

    const StatusIcon = statusOption.icon;
    const PriorityIcon = priorityOption.icon;

    const createdDate = task.createdAt
        ? dateFormatter.format(new Date(task.createdAt))
        : 'Failed to fetch';
    const dueDate = task.dueDate ? dateFormatter.format(new Date(task.dueDate)) : 'No due date';
    const projectKeyDisplay =
        task.projectKeyPrefix && task.taskNumber
            ? `${task.projectKeyPrefix}-${task.taskNumber}`
            : '-';

    const formatDueDateOption = (dateString: string) =>
        dueDateOptionFormatter.format(new Date(`${dateString}T00:00:00`));

    const getAssigneeInitials = (name: string | null | undefined): string => {
        return getNameInitials(name);
    };

    const closeMenus = () => {
        setOpenMenu(null);
    };

    const isNoOpUpdate = (payload: TaskFieldUpdatePayload) => {
        if (payload.status !== undefined && payload.status !== task.status) {
            return false;
        }

        if (payload.priority !== undefined && payload.priority !== task.priority) {
            return false;
        }

        if (payload.assigneeId !== undefined && payload.assigneeId !== task.assigneeId) {
            return false;
        }

        if (payload.dueDate !== undefined) {
            const currentDueDate = task.dueDate ? task.dueDate.slice(0, 10) : null;
            const nextDueDate = payload.dueDate ? payload.dueDate.slice(0, 10) : null;

            if (currentDueDate !== nextDueDate) {
                return false;
            }
        }

        return true;
    };

    const updateTaskField = async (payload: TaskFieldUpdatePayload) => {
        if (isNoOpUpdate(payload)) {
            closeMenus();
            return;
        }

        if (isUpdatingField) return;

        setIsUpdatingField(true);
        try {
            const response = await api.patch(`/tasks/${task.id}`, payload);
            const updatedTask = {
                ...task,
                ...response.data.task,
            };

            if (payload.assigneeId !== undefined) {
                const assignee = assignees.find((item) => item.id === payload.assigneeId) ?? null;
                updatedTask.assigneeName = assignee?.name ?? null;
            }

            onUpdated(updatedTask);
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error?.response?.data?.error || 'Failed to update task'
                : 'Failed to update task';
            toast.error(message);
        } finally {
            setIsUpdatingField(false);
            closeMenus();
        }
    };

    const handleDelete = () => {
        setOpenMenu(null);
        onDeleted(task.id);
    };

    const handleNavigate = () => {
        if (!workspaceId) return;
        const targetProjectId = projectId ?? task.projectId;
        navigate(`/workspace/${workspaceId}/project/${targetProjectId}/task/${task.id}`);
    };

    const handleContextMenu = (event: React.MouseEvent<HTMLDivElement>) => {
        event.preventDefault();
        setOpenMenu('actions');
    };

    return {
        openMenu,
        setOpenMenu,
        isDatePickerOpen,
        setIsDatePickerOpen,
        assignees,
        isAssigneesLoading,
        isUpdatingField,
        priorityStyles: PRIORITY_STYLES as Record<Task['priority'], string>,
        statusOption,
        priorityOption,
        StatusIcon,
        PriorityIcon,
        createdDate,
        dueDate,
        projectKeyDisplay,
        getAssigneeInitials,
        formatDueDateOption,
        closeMenus,
        updateTaskField,
        handleDelete,
        handleNavigate,
        handleContextMenu,
    };
};
