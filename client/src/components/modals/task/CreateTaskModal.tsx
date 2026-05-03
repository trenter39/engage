import api from '../../../api/axios';
import toast from 'react-hot-toast';
import { useEffect, useState, type SubmitEvent } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
    Calendar, Check, CircleDashed, CircleUserRound, Loader2, X, CalendarX2,
} from 'lucide-react';
import { type TaskPriority, type TaskStatus } from '../../../types/domain';
import { type CreateTaskModalProps } from '../../types';
import { DatePickerModal } from './DatePickerModal';
import { formatDateDisplay } from '../../../utils/dateHelpers';
import { DUE_DATE_OPTIONS, PRIORITY_OPTIONS, STATUS_OPTIONS, type WorkspaceAssigneeOption } from './taskModalOptions.ts';

export const CreateTaskModal = ({ isOpen, onClose, projectId, workspaceId, initialStatus, onCreated }: CreateTaskModalProps) => {
    // Form state for task fields and submit status
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [status, setstatus] = useState<TaskStatus>(initialStatus);
    const [priority, setPriority] = useState<TaskPriority>('none');
    const [assignees, setAssignees] = useState<WorkspaceAssigneeOption[]>([]);
    const [selectedAssigneeId, setSelectedAssigneeId] = useState<number | null>(null);
    const [dueDate, setDueDate] = useState('');
    
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false);
    const [isPriorityMenuOpen, setIsPriorityMenuOpen] = useState(false);
    const [isAssigneeMenuOpen, setIsAssigneeMenuOpen] = useState(false);
    const [isDueDateMenuOpen, setIsDueDateMenuOpen] = useState(false);
    const [isDatePickerModalOpen, setIsDatePickerModalOpen] = useState(false);
    const [isAssigneesLoading, setIsAssigneesLoading] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        setstatus(initialStatus);
        setIsStatusMenuOpen(false);
        setIsPriorityMenuOpen(false);
        setIsAssigneeMenuOpen(false);
        setIsDueDateMenuOpen(false);
        setIsDatePickerModalOpen(false);
        setSelectedAssigneeId(null);
    }, [isOpen, initialStatus]);

    useEffect(() => {
        if (!isOpen || !workspaceId) {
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
                toast.error('Failed to load assignees');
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
    }, [isOpen, workspaceId]);

    const statusOption = STATUS_OPTIONS.find((option) => option.value === status) ?? STATUS_OPTIONS[0];
    const priorityOption = PRIORITY_OPTIONS.find((option) => option.value === priority) ?? PRIORITY_OPTIONS[0];
    const selectedAssignee = assignees.find((assignee) => assignee.id === selectedAssigneeId) ?? null;
    const selectedAssigneeLabel = selectedAssignee?.name ?? 'Unassigned';
    const selectedDueDateLabel = dueDate ? formatDateDisplay(dueDate) : 'Due date';

    const getRoleLabel = (member: WorkspaceAssigneeOption) => {
        if (member.isOwner) return 'Owner';
        if (member.role === 'admin') return 'Admin';
        return 'Member';
    };

    // Submit form and create a task via API
    const handleSubmit = async (e: SubmitEvent) => {
        e.preventDefault();
        if (!title.trim()) return;

        setIsSubmitting(true);
        try {
            const response = await api.post('/tasks', {
                title,
                description: description.trim() || null,
                status: status,
                priority,
                projectId,
                assigneeId: selectedAssigneeId,
                dueDate: dueDate || null
            });

            const createdTask = {
                ...response.data.task,
                assigneeName: selectedAssignee?.name || null
            };

            onCreated(createdTask);
            toast.success('Task successfully created');
            resetAndClose();
        } catch (error) {
            toast.error("Couldn't create task");
        } finally {
            setIsSubmitting(false);
        }
    };

    // Reset form fields and close the modal
    const resetAndClose = () => {
        setTitle('');
        setDescription('');
        setstatus(initialStatus);
        setPriority('none');
        setAssignees([]);
        setSelectedAssigneeId(null);
        setDueDate('');
        setIsStatusMenuOpen(false);
        setIsPriorityMenuOpen(false);
        setIsAssigneeMenuOpen(false);
        setIsDueDateMenuOpen(false);
        setIsDatePickerModalOpen(false);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 px-4"
            onClick={resetAndClose}>
            <div
                className="w-full max-w-125 rounded-xl bg-white shadow-[0_24px_80px_rgba(15,23,42,0.18)]"
                onClick={(e) => e.stopPropagation()}>
                <div className="flex items-start justify-between px-6 pt-6 pb-1.5">
                    <h1 className="flex items-center gap-2 text-[16px] font-semibold text-black">
                        <CircleDashed size={16} />
                        New task
                    </h1>
                    <button
                        type="button"
                        onClick={resetAndClose}
                        className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition"
                        aria-label="Close task modal">
                        <X size={17} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="px-6 pb-6">
                    <p className="mb-5 max-w-90 text-[15px] leading-6 text-[#5B5B5B]">
                        Fill in the task details and choose the options below to create a new task.
                    </p>

                    <div className="space-y-3">
                        <input
                            type="text"
                            className="w-full h-11 rounded-lg border border-gray-200 px-4 outline-none placeholder:text-gray-400 focus:border-gray-400"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Task name"
                            required
                            autoFocus
                        />

                        <textarea
                            className="min-h-28 w-full resize-none rounded-lg border border-gray-200 px-4 py-3 outline-none placeholder:text-gray-400 focus:border-gray-400"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Task description"
                        />

                        <div className="grid grid-cols-2 gap-2">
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
                                        className="flex h-11 w-full items-center justify-between rounded-xl border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 transition-colors hover:cursor-pointer hover:border-gray-300 hover:bg-gray-50">
                                        <span className="flex items-center gap-2">
                                            <statusOption.icon size={15} className="text-gray-500" />
                                            {statusOption.label}
                                        </span>
                                    </button>
                                </DropdownMenu.Trigger>

                                <DropdownMenu.Portal>
                                    <DropdownMenu.Content
                                        side="top"
                                        sideOffset={4}
                                        align="start"
                                        className="z-60 w-70 overflow-hidden rounded-xl border border-gray-200 bg-white p-1 shadow-[0_16px_50px_rgba(15,23,42,0.14)]">
                                        {STATUS_OPTIONS.map((option) => {
                                            const OptionIcon = option.icon;
                                            const isActive = option.value === status;

                                            return (
                                                <DropdownMenu.Item
                                                    key={option.value}
                                                    onSelect={() => {
                                                        setstatus(option.value);
                                                        setIsStatusMenuOpen(false);
                                                    }}
                                                    className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                    <span className="flex items-center gap-2.5 text-gray-800">
                                                        <OptionIcon
                                                            size={16}
                                                            className='text-gray-400'
                                                        />
                                                        {option.label}
                                                    </span>
                                                    {isActive ? <Check size={16} className="text-gray-700" /> : null}
                                                </DropdownMenu.Item>
                                            );
                                        })}
                                    </DropdownMenu.Content>
                                </DropdownMenu.Portal>
                            </DropdownMenu.Root>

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
                                        className="flex h-11 w-full items-center justify-between rounded-xl border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 transition-colors hover:cursor-pointer hover:border-gray-300 hover:bg-gray-50">
                                        <span className="flex items-center gap-2">
                                            <priorityOption.icon size={15} className="text-gray-500" />
                                            {priorityOption.label}
                                        </span>
                                    </button>
                                </DropdownMenu.Trigger>

                                <DropdownMenu.Portal>
                                    <DropdownMenu.Content
                                        side="top"
                                        sideOffset={4}
                                        align="end"
                                        className="z-60 w-70 overflow-hidden rounded-xl border border-gray-200 bg-white p-1 shadow-[0_16px_50px_rgba(15,23,42,0.14)]">
                                        {PRIORITY_OPTIONS.map((option) => {
                                            const isActive = option.value === priority;
                                            const OptionIcon = option.icon;

                                            return (
                                                <DropdownMenu.Item
                                                    key={option.value}
                                                    onSelect={() => {
                                                        setPriority(option.value);
                                                        setIsPriorityMenuOpen(false);
                                                    }}
                                                    className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                    <span className="flex items-center gap-2.5 text-gray-800">
                                                        <OptionIcon
                                                            size={16}
                                                            className={option.value === 'none' ? 'text-gray-400' : 'text-gray-500'}
                                                        />
                                                        {option.label}
                                                    </span>
                                                    {isActive ? <Check size={16} className="text-gray-700" /> : null}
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
                                        disabled={!workspaceId || isAssigneesLoading}
                                        className="flex h-11 w-full items-center justify-between rounded-xl border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 transition-colors hover:cursor-pointer hover:border-gray-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60">
                                        <span className="flex items-center gap-2">
                                            <CircleUserRound size={15} className="text-gray-500" />
                                            {selectedAssigneeLabel}
                                        </span>
                                    </button>
                                </DropdownMenu.Trigger>

                                <DropdownMenu.Portal>
                                    <DropdownMenu.Content
                                        side="top"
                                        sideOffset={4}
                                        align="start"
                                        className="z-60 max-h-60 w-70 overflow-y-auto rounded-xl border border-gray-200 bg-white p-1 shadow-[0_16px_50px_rgba(15,23,42,0.14)]">
                                        <DropdownMenu.Item
                                            onSelect={() => {
                                                setSelectedAssigneeId(null);
                                                setIsAssigneeMenuOpen(false);
                                            }}
                                            className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                            <span className="flex items-center gap-2.5 text-gray-800">
                                                <CircleUserRound size={16} className="text-gray-400" />
                                                Unassigned
                                            </span>
                                            {selectedAssigneeId === null ? <Check size={16} className="text-gray-700" /> : null}
                                        </DropdownMenu.Item>

                                        {isAssigneesLoading ? (
                                            <div className="flex items-center gap-2 px-4 py-3 text-sm text-gray-500">
                                                <Loader2 size={16} className="animate-spin" />
                                                Loading assignees...
                                            </div>
                                        ) : assignees.length === 0 ? (
                                            <div className="px-4 py-3 text-sm text-gray-500">No workspace members found</div>
                                        ) : (
                                            assignees.map((member) => {
                                                const isActive = member.id === selectedAssigneeId;

                                                return (
                                                    <DropdownMenu.Item
                                                        key={member.id}
                                                        onSelect={() => {
                                                            setSelectedAssigneeId(member.id);
                                                            setIsAssigneeMenuOpen(false);
                                                        }}
                                                        className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                        <span className="flex min-w-0 items-center gap-2.5 text-gray-800">
                                                            <CircleUserRound size={16} className="shrink-0 text-gray-400" />
                                                            <span className="min-w-0 truncate">{member.name}</span>
                                                            <span className="shrink-0 text-xs text-gray-400">{getRoleLabel(member)}</span>
                                                        </span>
                                                        {isActive ? <Check size={16} className="text-gray-700" /> : null}
                                                    </DropdownMenu.Item>
                                                );
                                            })
                                        )}
                                    </DropdownMenu.Content>
                                </DropdownMenu.Portal>
                            </DropdownMenu.Root>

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
                                        className="flex h-11 w-full items-center justify-between rounded-xl border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 transition-colors hover:cursor-pointer hover:border-gray-300 hover:bg-gray-50">
                                        <span className="flex items-center gap-2">
                                            <Calendar size={15} className="text-gray-500" />
                                            {selectedDueDateLabel}
                                        </span>
                                    </button>
                                </DropdownMenu.Trigger>

                                <DropdownMenu.Portal>
                                    <DropdownMenu.Content
                                        side="top"
                                        sideOffset={4}
                                        align="end"
                                        className="z-60 max-h-80 w-70 overflow-y-auto rounded-xl border border-gray-200 bg-white p-1 shadow-[0_16px_50px_rgba(15,23,42,0.14)]">
                                        {dueDate ? (
                                            <DropdownMenu.Item
                                                onSelect={() => {
                                                    setDueDate('');
                                                    setIsDueDateMenuOpen(false);
                                                }}
                                                className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                <span className="flex items-center gap-2 text-gray-800">
                                                    <CalendarX2 size={15} className="text-gray-500" />
                                                    Remove due date
                                                </span>
                                                <span />
                                            </DropdownMenu.Item>
                                        ) : null}

                                        <DropdownMenu.Item
                                            onSelect={() => {
                                                setIsDatePickerModalOpen(true);
                                                setIsDueDateMenuOpen(false);
                                            }}
                                            className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                            <span className="flex items-center gap-2 text-gray-800">
                                                <Calendar size={15} className="text-gray-500" />
                                                Custom...
                                            </span>
                                        </DropdownMenu.Item>

                                        {DUE_DATE_OPTIONS.map((option) => {
                                            const dateData = option.getValue();
                                            const isActive = dueDate === dateData.dateString;

                                            return (
                                                <DropdownMenu.Item
                                                    key={option.label}
                                                    onSelect={() => {
                                                        setDueDate(dateData.dateString);
                                                        setIsDueDateMenuOpen(false);
                                                    }}
                                                    className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                    <span className="flex items-center justify-between gap-2 text-gray-800">
                                                        <Calendar size={15} className="text-gray-500" />
                                                        {option.label} • <span className="text-gray-500">{dateData.display}</span>
                                                    </span>
                                                    {isActive ? <Check size={16} className="text-gray-700" /> : null}
                                                </DropdownMenu.Item>
                                            );
                                        })}
                                    </DropdownMenu.Content>
                                </DropdownMenu.Portal>
                            </DropdownMenu.Root>
                        </div>
                    </div>

                    <div className="mt-6 flex justify-end">
                        <button
                            type="submit"
                            disabled={isSubmitting || !title.trim()}
                            className="w-full rounded-xl bg-black py-3.5 font-medium text-white transition-colors hover:cursor-pointer hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
                            {isSubmitting ? 'Creating task...' : 'Create task'}
                        </button>
                    </div>
                </form>

                <DatePickerModal
                    isOpen={isDatePickerModalOpen}
                    onClose={() => setIsDatePickerModalOpen(false)}
                    onSelect={(dateString) => {
                        setDueDate(dateString);
                        setIsDatePickerModalOpen(false);
                    }}
                    initialDate={dueDate}
                />
            </div>
        </div>
    );
}