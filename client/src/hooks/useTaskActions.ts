import api from '../api/axios';
import toast from 'react-hot-toast';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { type Task, type WorkspaceMemberRole } from '../types/domain';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../components/modals/task/taskModalOptions';

export type TaskFieldUpdatePayload = {
    status?: 'todo' | 'in_progress' | 'done';
    priority?: 'none' | 'low' | 'medium' | 'high';
    assigneeId?: number | null;
    dueDate?: string | null;
};

export type WorkspaceAssigneeOption = {
    id: number;
    name: string;
    role: WorkspaceMemberRole;
    isOwner: boolean;
};

export type OpenMenu = 'status' | 'priority' | 'assignee' | 'dueDate' | 'actions' | null;

interface UseTaskActionsProps {
    task: Task;
    workspaceId: number | null;
    projectId?: number;
    onUpdated: (updatedTask: Task) => void;
    onDeleted: (taskId: number) => void;
}

export const useTaskActions = ({ task, workspaceId, projectId, onUpdated, onDeleted }: UseTaskActionsProps) => {
    const navigate = useNavigate();

    const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
    const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

    const [assignees, setAssignees] = useState<WorkspaceAssigneeOption[]>([]);
    const [isAssigneesLoading, setIsAssigneesLoading] = useState(false);

    const [isUpdatingField, setIsUpdatingField] = useState(false);

    const dateFormatter = useMemo(
        () => new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit' }),
        []
    );
    const dueDateOptionFormatter = useMemo(
        () => new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        []
    );

    const priorityStyles: Record<Task['priority'], string> = {
        none: 'bg-gray-100 text-gray-600',
        low: 'bg-green-100 text-green-700',
        medium: 'bg-yellow-100 text-yellow-700',
        high: 'bg-red-100 text-red-700',
    };

    const statusOption = STATUS_OPTIONS.find((option) => option.value === task.status) ?? STATUS_OPTIONS[0];
    const priorityOption = PRIORITY_OPTIONS.find((option) => option.value === task.priority) ?? PRIORITY_OPTIONS[0];
    
    const StatusIcon = statusOption.icon;
    const PriorityIcon = priorityOption.icon;

    const createdDate = task.createdAt ? dateFormatter.format(new Date(task.createdAt)) : 'Failed to fetch';
    const dueDate = task.dueDate ? dateFormatter.format(new Date(task.dueDate)) : 'No due date';
    const projectKeyDisplay = task.projectKeyPrefix && task.taskNumber ? `${task.projectKeyPrefix}-${task.taskNumber}` : '-';

    const getAssigneeInitials = (name: string | null | undefined): string => {
        if (!name) return 'U';
        return name
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((part: string) => part[0]?.toUpperCase())
            .join('') || 'U';
    };

    const formatDueDateOption = (dateString: string) =>
        dueDateOptionFormatter.format(new Date(`${dateString}T00:00:00`));

    const closeMenus = () => {
        setOpenMenu(null);
    };

    const updateTaskField = async (payload: TaskFieldUpdatePayload) => {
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
        } catch (error) {
            toast.error("Couldn't update task");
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

    useEffect(() => {
        if (!workspaceId) {
            setAssignees([]);
            return;
        }

        let isActive = true;

        const fetchAssignees = async () => {
            setIsAssigneesLoading(true);
            try {
                const response = await api.get<{ users?: WorkspaceAssigneeOption[] }>(
                    `/workspaces/${workspaceId}/members?view=assignee`
                );

                if (!isActive) return;
                setAssignees(response.data.users ?? []);
            } catch (error) {
                if (!isActive) return;
                setAssignees([]);
            } finally {
                if (isActive) {
                    setIsAssigneesLoading(false);
                }
            }
        };

        fetchAssignees();

        return () => {
            isActive = false;
        };
    }, [workspaceId]);

    return {
        openMenu,
        setOpenMenu,
        isDatePickerOpen,
        setIsDatePickerOpen,
        assignees,
        isAssigneesLoading,
        isUpdatingField,
        priorityStyles,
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
