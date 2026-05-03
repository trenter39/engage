import api from '../api/axios';
import toast from 'react-hot-toast';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Draggable } from '@hello-pangea/dnd';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { SquareArrowOutUpRight, Check, MoreHorizontal, Calendar, CalendarX, Trash2, CircleUserRound, ChevronRight } from 'lucide-react';
import { type TaskCardProps } from './types';
import {
    DUE_DATE_OPTIONS,
    PRIORITY_OPTIONS,
    STATUS_OPTIONS,
    type WorkspaceAssigneeOption,
} from './modals/task/taskModalOptions';
import { DatePickerModal } from './modals/task/DatePickerModal';

type TaskFieldUpdatePayload = {
    status?: 'todo' | 'in_progress' | 'done';
    priority?: 'none' | 'low' | 'medium' | 'high';
    assigneeId?: number | null;
    dueDate?: string | null;
};

export const TaskCard = ({ task, index, onUpdated, onDeleted, workspaceId, projectId }: TaskCardProps) => {
    const navigate = useNavigate();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false);
    const [isPriorityMenuOpen, setIsPriorityMenuOpen] = useState(false);
    const [isAssigneeMenuOpen, setIsAssigneeMenuOpen] = useState(false);
    const [isDueDateMenuOpen, setIsDueDateMenuOpen] = useState(false);
    const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

    const [assignees, setAssignees] = useState<WorkspaceAssigneeOption[]>([]);
    const [isAssigneesLoading, setIsAssigneesLoading] = useState(false);
    const [isUpdatingField, setIsUpdatingField] = useState(false);

    const priorityStyles = {
        none: 'bg-gray-100 text-gray-600',
        low: 'bg-green-100 text-green-700',
        medium: 'bg-yellow-100 text-yellow-700',
        high: 'bg-red-100 text-red-700',
    };

    const dateFormatter = useMemo(
        () => new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit' }),
        []
    );
    const dueDateOptionFormatter = useMemo(
        () => new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        []
    );

    const createdDate = task.createdAt ? dateFormatter.format(new Date(task.createdAt)) : 'Failed to fetch';
    const dueDate = task.dueDate ? dateFormatter.format(new Date(task.dueDate)) : 'No due date';
    const formatDueDateOption = (dateString: string) => dueDateOptionFormatter.format(new Date(`${dateString}T00:00:00`));
    const statusOption = STATUS_OPTIONS.find((option) => option.value === task.status) ?? STATUS_OPTIONS[0];
    const priorityOption = PRIORITY_OPTIONS.find((option) => option.value === task.priority) ?? PRIORITY_OPTIONS[0];
    const StatusIcon = statusOption.icon;
    const PriorityIcon = priorityOption.icon;

    const getAssigneeInitials = (name: string | null | undefined): string => {
        if (!name) return 'U';
        return name
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((part: string) => part[0]?.toUpperCase())
            .join('') || 'U';
    };

    const projectKeyDisplay = task.projectKeyPrefix && task.taskNumber
        ? `${task.projectKeyPrefix}-${task.taskNumber}`
        : '-';



    const closeInlineMenus = () => {
        setIsStatusMenuOpen(false);
        setIsPriorityMenuOpen(false);
        setIsAssigneeMenuOpen(false);
        setIsDueDateMenuOpen(false);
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
            closeInlineMenus();
        }
    };

    const handleDelete = () => {
        setIsMenuOpen(false);
        onDeleted(task.id);
    };

    const handleNavigate = () => {
        if (!workspaceId) return;
        navigate(`/workspace/${workspaceId}/project/${projectId}/task/${task.id}`);
    };

    const handleContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsMenuOpen(true);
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
                const response = await api.get<{ users?: WorkspaceAssigneeOption[] }>(`/workspaces/${workspaceId}/members?view=assignee`);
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

    return (
        <>
            <Draggable draggableId={task.id.toString()} index={index}>
                {(provided) => (
                    <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        {...provided.dragHandleProps}
                        onContextMenu={handleContextMenu}
                        className="bg-white p-4 rounded-xl shadow-sm border border-gray-200/60 mb-3 hover:border-gray-300 transition-colors">

                        <div className="flex justify-between items-start mb-1.5">
                            <div className="flex items-center gap-2 mb-2">
                                <DropdownMenu.Root
                                    open={isStatusMenuOpen}
                                    onOpenChange={(open) => {
                                        setIsStatusMenuOpen(open);
                                        if (open) {
                                            setIsPriorityMenuOpen(false);
                                            setIsAssigneeMenuOpen(false);
                                            setIsDueDateMenuOpen(false);
                                        }
                                    }}>
                                    <DropdownMenu.Trigger asChild>
                                        <button
                                            type="button"
                                            disabled={isUpdatingField}
                                            onClick={(e) => e.stopPropagation()}
                                            className="inline-flex items-center gap-1 rounded-full py-1 text-gray-500 hover:text-gray-700 hover:cursor-pointer disabled:opacity-50">
                                            <StatusIcon size={16} className="shrink-0" />
                                        </button>
                                    </DropdownMenu.Trigger>

                                    <DropdownMenu.Portal>
                                        <DropdownMenu.Content
                                            sideOffset={6}
                                            align="start"
                                            onClick={(e) => e.stopPropagation()}
                                            className="z-20 w-42 overflow-hidden rounded-xl border border-gray-200 bg-white p-1 shadow-[0_16px_50px_rgba(15,23,42,0.14)]">
                                            {STATUS_OPTIONS.map((option) => {
                                                const OptionIcon = option.icon;
                                                const isActive = option.value === task.status;

                                                return (
                                                    <DropdownMenu.Item
                                                        key={option.value}
                                                        onSelect={() => updateTaskField({ status: option.value })}
                                                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                        <span className="flex items-center gap-2 text-gray-800">
                                                            <OptionIcon size={15} className="text-gray-500" />
                                                            {option.label}
                                                        </span>
                                                        {isActive ? <Check size={14} className="text-gray-700" /> : null}
                                                    </DropdownMenu.Item>
                                                );
                                            })}
                                        </DropdownMenu.Content>
                                    </DropdownMenu.Portal>
                                </DropdownMenu.Root>

                                <span className="text-xs font-bold text-gray-700 bg-gray-100 px-2 py-1 rounded">
                                    {projectKeyDisplay}
                                </span>

                                <DropdownMenu.Root
                                    open={isPriorityMenuOpen}
                                    onOpenChange={(open) => {
                                        setIsPriorityMenuOpen(open);
                                        if (open) {
                                            setIsStatusMenuOpen(false);
                                            setIsAssigneeMenuOpen(false);
                                            setIsDueDateMenuOpen(false);
                                        }
                                    }}>
                                    <DropdownMenu.Trigger asChild>
                                        <button
                                            type="button"
                                            disabled={isUpdatingField}
                                            onClick={(e) => e.stopPropagation()}
                                            className={`inline-flex items-center gap-1 text-xs font-bold uppercase px-2 py-1 rounded hover:cursor-pointer ${priorityStyles[task.priority]} disabled:opacity-50`}>
                                            {priorityOption.label}
                                        </button>
                                    </DropdownMenu.Trigger>

                                    <DropdownMenu.Portal>
                                        <DropdownMenu.Content
                                            sideOffset={6}
                                            align="start"
                                            onClick={(e) => e.stopPropagation()}
                                            className="z-20 w-48 overflow-hidden rounded-xl border border-gray-200 bg-white p-1 shadow-[0_16px_50px_rgba(15,23,42,0.14)]">
                                            {PRIORITY_OPTIONS.map((option) => {
                                                const OptionIcon = option.icon;
                                                const isActive = option.value === task.priority;

                                                return (
                                                    <DropdownMenu.Item
                                                        key={option.value}
                                                        onSelect={() => updateTaskField({ priority: option.value })}
                                                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                        <span className="flex items-center gap-2 text-gray-800">
                                                            <OptionIcon size={15} className="text-gray-500" />
                                                            {option.label}
                                                        </span>
                                                        {isActive ? <Check size={14} className="text-gray-700" /> : null}
                                                    </DropdownMenu.Item>
                                                );
                                            })}
                                        </DropdownMenu.Content>
                                    </DropdownMenu.Portal>
                                </DropdownMenu.Root>

                                <DropdownMenu.Root
                                    open={isAssigneeMenuOpen}
                                    onOpenChange={(open) => {
                                        setIsAssigneeMenuOpen(open);
                                        if (open) {
                                            setIsStatusMenuOpen(false);
                                            setIsPriorityMenuOpen(false);
                                            setIsDueDateMenuOpen(false);
                                        }
                                    }}>
                                    <DropdownMenu.Trigger asChild>
                                        <button
                                            type="button"
                                            disabled={isUpdatingField}
                                            onClick={(e) => e.stopPropagation()}
                                            className="inline-flex items-center gap-1 rounded-full hover:cursor-pointer disabled:opacity-50">
                                            {task.assigneeId && task.assigneeName ? (
                                                <div className="w-6 h-6 rounded-full bg-gray-300 text-gray-800 flex items-center justify-center text-[10px] font-semibold shrink-0">
                                                    {getAssigneeInitials(task.assigneeName)}
                                                </div>
                                            ) : (
                                                <CircleUserRound size={18} className="text-gray-400" />
                                            )}
                                        </button>
                                    </DropdownMenu.Trigger>

                                    <DropdownMenu.Portal>
                                        <DropdownMenu.Content
                                            sideOffset={6}
                                            align="start"
                                            onClick={(e) => e.stopPropagation()}
                                            className="z-20 w-56 overflow-hidden rounded-xl border border-gray-200 bg-white p-1 shadow-[0_16px_50px_rgba(15,23,42,0.14)]">
                                            <DropdownMenu.Item
                                                onSelect={() => updateTaskField({ assigneeId: null })}
                                                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                <span className="flex items-center gap-2 text-gray-800">
                                                    <CircleUserRound size={18} className="text-gray-500" />
                                                    Unassigned
                                                </span>
                                                {task.assigneeId === null ? <Check size={14} className="text-gray-700" /> : null}
                                            </DropdownMenu.Item>

                                            {isAssigneesLoading ? (
                                                <p className="px-3 py-2 text-xs text-gray-500">Loading assignees...</p>
                                            ) : (
                                                assignees.map((assignee) => {

                                                    return (
                                                        <DropdownMenu.Item
                                                            key={assignee.id}
                                                            onSelect={() => updateTaskField({ assigneeId: assignee.id })}
                                                            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                            <span className="flex items-center gap-2 text-gray-800">
                                                                <div className="w-4.75 h-4.75 rounded-full bg-gray-300 text-gray-800 flex items-center justify-center text-[8px] font-semibold shrink-0">
                                                                    {getAssigneeInitials(assignee.name)}
                                                                </div>
                                                                <span className="text-gray-800">{assignee.name}</span>
                                                            </span>
                                                            {assignee.id === task.assigneeId ? <Check size={14} className="text-gray-700" /> : null}
                                                        </DropdownMenu.Item>
                                                    );
                                                })
                                            )}
                                        </DropdownMenu.Content>
                                    </DropdownMenu.Portal>
                                </DropdownMenu.Root>
                            </div>

                            <DropdownMenu.Root open={isMenuOpen} onOpenChange={setIsMenuOpen}>
                                <DropdownMenu.Trigger asChild>
                                    <button
                                        type="button"
                                        onClick={(e) => e.stopPropagation()}
                                        className="shrink-0 p-1 text-[#5B5B5B] transition-colors hover:cursor-pointer hover:text-black"
                                        aria-label="Task actions">
                                        <MoreHorizontal size={15} />
                                    </button>
                                </DropdownMenu.Trigger>

                                <DropdownMenu.Portal>
                                    <DropdownMenu.Content
                                        align="start"
                                        sideOffset={4}
                                        onClick={(e) => e.stopPropagation()}
                                        className="z-20 w-56 rounded-lg border border-gray-200 bg-white p-1 shadow-md">

                                        <DropdownMenu.Sub>
                                            <DropdownMenu.SubTrigger className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-gray-700 outline-none hover:cursor-pointer focus:bg-gray-50">
                                                <StatusIcon size={15} className="text-gray-500" />
                                                Status
                                                <ChevronRight size={13} className="ml-auto shrink-0 text-gray-400" />
                                            </DropdownMenu.SubTrigger>
                                            <DropdownMenu.SubContent className="ml-0.5 w-52 rounded-lg border border-gray-200 bg-white p-1 shadow-md">
                                                {STATUS_OPTIONS.map((option) => {
                                                    const OptionIcon = option.icon;

                                                    return (
                                                        <DropdownMenu.Item
                                                            key={option.value}
                                                            onSelect={() => {
                                                                setIsMenuOpen(false);
                                                                updateTaskField({ status: option.value });
                                                            }}
                                                            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                            <span className="flex items-center gap-2 text-gray-800">
                                                                <OptionIcon size={15} className="text-gray-500" />
                                                                {option.label}
                                                            </span>
                                                            {option.value === task.status ? <Check size={14} className="text-gray-700" /> : null}
                                                        </DropdownMenu.Item>
                                                    );
                                                })}
                                            </DropdownMenu.SubContent>
                                        </DropdownMenu.Sub>

                                        <DropdownMenu.Sub>
                                            <DropdownMenu.SubTrigger className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-gray-700 outline-none hover:cursor-pointer focus:bg-gray-50">
                                                <PriorityIcon size={15} className="text-gray-500" />
                                                Priority
                                                <ChevronRight size={13} className="ml-auto shrink-0 text-gray-400" />
                                            </DropdownMenu.SubTrigger>
                                            <DropdownMenu.SubContent className="ml-0.5 w-52 rounded-lg border border-gray-200 bg-white p-1 shadow-md">
                                                {PRIORITY_OPTIONS.map((option) => {
                                                    const OptionIcon = option.icon;

                                                    return (
                                                        <DropdownMenu.Item
                                                            key={option.value}
                                                            onSelect={() => {
                                                                setIsMenuOpen(false);
                                                                updateTaskField({ priority: option.value });
                                                            }}
                                                            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                            <span className="flex items-center gap-2 text-gray-800">
                                                                <OptionIcon size={15} className="text-gray-500" />
                                                                {option.label}
                                                            </span>
                                                            {option.value === task.priority ? <Check size={14} className="text-gray-700" /> : null}
                                                        </DropdownMenu.Item>
                                                    );
                                                })}
                                            </DropdownMenu.SubContent>
                                        </DropdownMenu.Sub>

                                        <DropdownMenu.Sub>
                                            <DropdownMenu.SubTrigger className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-gray-700 outline-none hover:cursor-pointer focus:bg-gray-50">
                                                <CircleUserRound size={15} className="text-gray-500" />
                                                Assignee
                                                <ChevronRight size={13} className="ml-auto shrink-0 text-gray-400" />
                                            </DropdownMenu.SubTrigger>
                                            <DropdownMenu.SubContent className="ml-0.5 w-56 rounded-lg border border-gray-200 bg-white p-1 shadow-md">
                                                <DropdownMenu.Item
                                                    onSelect={() => {
                                                        setIsMenuOpen(false);
                                                        updateTaskField({ assigneeId: null });
                                                    }}
                                                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                    <span className="flex items-center gap-2 text-gray-800">
                                                        <CircleUserRound size={18} className="text-gray-500" />
                                                        Unassigned
                                                    </span>
                                                    {task.assigneeId === null ? <Check size={14} className="text-gray-700" /> : null}
                                                </DropdownMenu.Item>

                                                {isAssigneesLoading ? (
                                                    <p className="px-3 py-2 text-xs text-gray-500">Loading assignees...</p>
                                                ) : (
                                                    assignees.map((assignee) => (
                                                        <DropdownMenu.Item
                                                            key={assignee.id}
                                                            onSelect={() => {
                                                                setIsMenuOpen(false);
                                                                updateTaskField({ assigneeId: assignee.id });
                                                            }}
                                                            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                            <span className="flex items-center gap-2 text-gray-800">
                                                                <div className="w-4.75 h-4.75 rounded-full bg-gray-300 text-gray-800 flex items-center justify-center text-[8px] font-semibold shrink-0">
                                                                    {getAssigneeInitials(assignee.name)}
                                                                </div>
                                                                <span className="text-gray-800">{assignee.name}</span>
                                                            </span>
                                                            {assignee.id === task.assigneeId ? <Check size={14} className="text-gray-700" /> : null}
                                                        </DropdownMenu.Item>
                                                    ))
                                                )}
                                            </DropdownMenu.SubContent>
                                        </DropdownMenu.Sub>

                                        <DropdownMenu.Sub>
                                            <DropdownMenu.SubTrigger className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-gray-700 outline-none hover:cursor-pointer focus:bg-gray-50">
                                                <Calendar size={15} className="text-gray-500" />
                                                Due date
                                                <ChevronRight size={13} className="ml-auto shrink-0 text-gray-400" />
                                            </DropdownMenu.SubTrigger>
                                            <DropdownMenu.SubContent className="ml-0.5 w-56 rounded-lg border border-gray-200 bg-white p-1 shadow-md">
                                                <DropdownMenu.Item
                                                    onSelect={() => {
                                                        setIsMenuOpen(false);
                                                        updateTaskField({ dueDate: null });
                                                    }}
                                                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                    <span className="flex items-start gap-2 text-gray-800">
                                                        <CalendarX size={15} className="mt-0.5 text-gray-500" />
                                                        <span className="flex flex-col leading-tight">
                                                            <span>No due date</span>
                                                            <span className="text-xs text-gray-500">Remove deadline</span>
                                                        </span>
                                                    </span>
                                                    {!task.dueDate ? <Check size={14} className="text-gray-700" /> : null}
                                                </DropdownMenu.Item>

                                                {DUE_DATE_OPTIONS.map((option) => {
                                                    const value = option.getValue();
                                                    const isActive = task.dueDate ? task.dueDate.slice(0, 10) === value.dateString : false;

                                                    return (
                                                        <DropdownMenu.Item
                                                            key={option.label}
                                                            onSelect={() => {
                                                                setIsMenuOpen(false);
                                                                updateTaskField({ dueDate: value.dateString });
                                                            }}
                                                            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                            <span className="flex items-start gap-2 text-gray-800">
                                                                <Calendar size={15} className="mt-0.5 text-gray-500" />
                                                                <span className="flex flex-col leading-tight">
                                                                    <span>{option.label}</span>
                                                                    <span className="text-xs text-gray-500">{formatDueDateOption(value.dateString)}</span>
                                                                </span>
                                                            </span>
                                                            {isActive ? <Check size={14} className="text-gray-700" /> : null}
                                                        </DropdownMenu.Item>
                                                    );
                                                })}
                                            </DropdownMenu.SubContent>
                                        </DropdownMenu.Sub>

                                        <div className="my-1 border-t border-gray-100" />

                                        <DropdownMenu.Item
                                            onSelect={() => {
                                                setIsMenuOpen(false);
                                                handleNavigate();
                                            }}
                                            className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-gray-700 outline-none hover:cursor-pointer focus:bg-gray-50">
                                            <SquareArrowOutUpRight size={15} /> View
                                        </DropdownMenu.Item>
                                        <DropdownMenu.Item
                                            onSelect={handleDelete}
                                            className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 outline-none hover:cursor-pointer focus:bg-red-50">
                                            <Trash2 size={15} /> Delete
                                        </DropdownMenu.Item>
                                    </DropdownMenu.Content>
                                </DropdownMenu.Portal>
                            </DropdownMenu.Root>
                        </div>

                        {/* Title */}
                        <div>
                            <h4 className="font-semibold text-black text-sm leading-snug mb-1.5">
                                {task.title}
                            </h4>

                            {task.description && (
                                <p className="text-sm text-gray-500 line-clamp-2 mb-1.5">
                                    {task.description}
                                </p>
                            )}

                            <div className="flex items-center justify-between text-sm text-gray-500">
                                <span>Created {createdDate}</span>
                                <DropdownMenu.Root
                                    open={isDueDateMenuOpen}
                                    onOpenChange={(open) => {
                                        setIsDueDateMenuOpen(open);
                                        if (open) {
                                            setIsStatusMenuOpen(false);
                                            setIsPriorityMenuOpen(false);
                                            setIsAssigneeMenuOpen(false);
                                        }
                                    }}>
                                    <DropdownMenu.Trigger asChild>
                                        <button
                                            type="button"
                                            disabled={isUpdatingField}
                                            onClick={(e) => e.stopPropagation()}
                                            className="inline-flex items-center gap-1 font-medium text-[#5B5B5B] hover:text-black hover:cursor-pointer disabled:opacity-50">
                                            <span>{dueDate}</span>
                                            <CalendarX size={14} />
                                        </button>
                                    </DropdownMenu.Trigger>

                                    <DropdownMenu.Portal>
                                        <DropdownMenu.Content
                                            sideOffset={6}
                                            align="start"
                                            onClick={(e) => e.stopPropagation()}
                                            className="z-20 w-52 overflow-hidden rounded-xl border border-gray-200 bg-white p-1 shadow-[0_16px_50px_rgba(15,23,42,0.14)]">
                                            <DropdownMenu.Item
                                                onSelect={() => {
                                                    setIsMenuOpen(false);
                                                    setIsDatePickerOpen(true);
                                                }}
                                                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                <span className="flex items-start gap-2 text-gray-800">
                                                    <Calendar size={15} className="mt-0.5 text-gray-500" />
                                                    <span className="flex flex-col leading-tight">
                                                        <span>Custom</span>
                                                        <span className="text-xs text-gray-500">Pick a specific date</span>
                                                    </span>
                                                </span>
                                            </DropdownMenu.Item>

                                            <DropdownMenu.Item
                                                onSelect={() => updateTaskField({ dueDate: null })}
                                                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                <span className="flex items-start gap-2 text-gray-800">
                                                    <CalendarX size={15} className="mt-0.5 text-gray-500" />
                                                    <span className="flex flex-col leading-tight">
                                                        <span>No due date</span>
                                                        <span className="text-xs text-gray-500">Remove deadline</span>
                                                    </span>
                                                </span>
                                                {!task.dueDate ? <Check size={14} className="text-gray-700" /> : null}
                                            </DropdownMenu.Item>

                                            {DUE_DATE_OPTIONS.map((option) => {
                                                const value = option.getValue();
                                                const isActive = task.dueDate ? task.dueDate.slice(0, 10) === value.dateString : false;

                                                return (
                                                    <DropdownMenu.Item
                                                        key={option.label}
                                                        onSelect={() => {
                                                            setIsMenuOpen(false);
                                                            updateTaskField({ dueDate: value.dateString });
                                                        }}
                                                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                        <span className="flex items-start gap-2 text-gray-800">
                                                            <Calendar size={15} className="mt-0.5 text-gray-500" />
                                                            <span className="flex flex-col leading-tight">
                                                                <span>{option.label}</span>
                                                                <span className="text-xs text-gray-500">{formatDueDateOption(value.dateString)}</span>
                                                            </span>
                                                        </span>
                                                        {isActive ? <Check size={14} className="text-gray-700" /> : null}
                                                    </DropdownMenu.Item>
                                                );
                                            })}
                                        </DropdownMenu.Content>
                                    </DropdownMenu.Portal>
                                </DropdownMenu.Root>
                            </div>
                        </div>
                    </div>
                )}
            </Draggable>


            <DatePickerModal
                isOpen={isDatePickerOpen}
                onClose={() => setIsDatePickerOpen(false)}
                onSelect={(dateString) => {
                    setIsDatePickerOpen(false);
                    updateTaskField({ dueDate: dateString });
                }}
                initialDate={task.dueDate ? task.dueDate.slice(0, 10) : undefined}
            />
        </>
    );
};