import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
    Check,
    Calendar,
    CalendarX,
    CircleUserRound,
    ChevronRight,
    SquareArrowOutUpRight,
    Trash,
} from 'lucide-react';
import { type ReactNode } from 'react';
import { type Task } from '../../types/domain';
import {
    STATUS_OPTIONS,
    PRIORITY_OPTIONS,
    DUE_DATE_OPTIONS,
    type WorkspaceAssigneeOption,
} from '../modals/task/taskModalOptions';

interface TaskContextMenuProps {
    task: Task;
    isMenuOpen?: boolean;
    onMenuOpenChange?: (open: boolean) => void;
    assignees: WorkspaceAssigneeOption[];
    isAssigneesLoading: boolean;
    statusOption: (typeof STATUS_OPTIONS)[number];
    priorityOption: (typeof PRIORITY_OPTIONS)[number];
    priorityStyles: Record<Task['priority'], string>;
    formatDueDateOption: (dateString: string) => string;
    getAssigneeInitials: (name: string | null | undefined) => string;
    onStatusSelect: (status: Task['status']) => void;
    onPrioritySelect: (priority: Task['priority']) => void;
    onAssigneeSelect: (assigneeId: number | null) => void;
    onDueDateSelect: (dateString: string) => void;
    onOpenDatePicker: () => void;
    onView?: () => void;
    onDelete?: () => void;
    showViewButton?: boolean;
    showDeleteButton?: boolean;
    moreHorizontalIcon?: boolean;
    triggerIcon?: 'more-horizontal' | 'more-vertical';
    trigger: ReactNode;
}

export const TaskContextMenu = ({
    task,
    isMenuOpen,
    onMenuOpenChange,
    assignees,
    isAssigneesLoading,
    statusOption,
    priorityOption,
    priorityStyles,
    formatDueDateOption,
    getAssigneeInitials,
    onStatusSelect,
    onPrioritySelect,
    onAssigneeSelect,
    onDueDateSelect,
    onOpenDatePicker,
    onView,
    onDelete,
    showViewButton = true,
    showDeleteButton = true,
    trigger,
}: TaskContextMenuProps) => {
    void priorityStyles;

    const PriorityIcon = priorityOption.icon;
    const StatusIcon = statusOption.icon;
    const isControlled = typeof isMenuOpen === 'boolean' && typeof onMenuOpenChange === 'function';
    const closeMenu = () => onMenuOpenChange?.(false);

    return (
        <DropdownMenu.Root
            {...(isControlled ? { open: isMenuOpen, onOpenChange: onMenuOpenChange } : {})}
        >
            <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>

            <DropdownMenu.Portal>
                <DropdownMenu.Content
                    align="start"
                    sideOffset={4}
                    onClick={(e) => e.stopPropagation()}
                    className="z-20 w-56 rounded-lg border border-gray-200 bg-white p-1 shadow-md"
                >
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
                                            closeMenu();
                                            onStatusSelect(option.value);
                                        }}
                                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100"
                                    >
                                        <span className="flex items-center gap-2 text-gray-800">
                                            <OptionIcon size={15} className="text-gray-500" />
                                            {option.label}
                                        </span>
                                        {option.value === task.status ? (
                                            <Check size={14} className="text-gray-700" />
                                        ) : null}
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
                                            closeMenu();
                                            onPrioritySelect(option.value);
                                        }}
                                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100"
                                    >
                                        <span className="flex items-center gap-2 text-gray-800">
                                            <OptionIcon size={15} className="text-gray-500" />
                                            {option.label}
                                        </span>
                                        {option.value === task.priority ? (
                                            <Check size={14} className="text-gray-700" />
                                        ) : null}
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
                                    closeMenu();
                                    onAssigneeSelect(null);
                                }}
                                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100"
                            >
                                <span className="flex items-center gap-2 text-gray-800">
                                    <CircleUserRound size={18} className="text-gray-500" />
                                    Unassigned
                                </span>
                                {task.assigneeId === null ? (
                                    <Check size={14} className="text-gray-700" />
                                ) : null}
                            </DropdownMenu.Item>

                            {isAssigneesLoading ? (
                                <p className="px-3 py-2 text-xs text-gray-500">
                                    Loading assignees...
                                </p>
                            ) : (
                                assignees.map((assignee) => (
                                    <DropdownMenu.Item
                                        key={assignee.id}
                                        onSelect={() => {
                                            closeMenu();
                                            onAssigneeSelect(assignee.id);
                                        }}
                                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100"
                                    >
                                        <span className="flex items-center gap-2 text-gray-800">
                                            <div className="w-4.75 h-4.75 rounded-full bg-gray-300 text-gray-800 flex items-center justify-center text-[8px] font-semibold shrink-0">
                                                {getAssigneeInitials(assignee.name)}
                                            </div>
                                            <span className="text-gray-800">{assignee.name}</span>
                                        </span>
                                        {assignee.id === task.assigneeId ? (
                                            <Check size={14} className="text-gray-700" />
                                        ) : null}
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
                                    closeMenu();
                                    onOpenDatePicker();
                                }}
                                className="flex w-full items-start gap-2 rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100"
                            >
                                <span className="flex items-start gap-2 text-gray-800">
                                    <Calendar size={15} className="mt-0.5 text-gray-500" />
                                    <span className="flex flex-col leading-tight">
                                        <span>Custom date</span>
                                        <span className="text-xs text-gray-500">
                                            Choose a specific due date
                                        </span>
                                    </span>
                                </span>
                            </DropdownMenu.Item>

                            <DropdownMenu.Item
                                onSelect={() => {
                                    closeMenu();
                                    onDueDateSelect('');
                                }}
                                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100"
                            >
                                <span className="flex items-start gap-2 text-gray-800">
                                    <CalendarX size={15} className="mt-0.5 text-gray-500" />
                                    <span className="flex flex-col leading-tight">
                                        <span>No due date</span>
                                        <span className="text-xs text-gray-500">
                                            Remove deadline
                                        </span>
                                    </span>
                                </span>
                                {!task.dueDate ? (
                                    <Check size={14} className="text-gray-700" />
                                ) : null}
                            </DropdownMenu.Item>

                            {DUE_DATE_OPTIONS.map((option) => {
                                const value = option.getValue();
                                const isActive = task.dueDate
                                    ? task.dueDate.slice(0, 10) === value.dateString
                                    : false;

                                return (
                                    <DropdownMenu.Item
                                        key={option.label}
                                        onSelect={() => {
                                            closeMenu();
                                            onDueDateSelect(value.dateString);
                                        }}
                                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100"
                                    >
                                        <span className="flex items-start gap-2 text-gray-800">
                                            <Calendar size={15} className="mt-0.5 text-gray-500" />
                                            <span className="flex flex-col leading-tight">
                                                <span>{option.label}</span>
                                                <span className="text-xs text-gray-500">
                                                    {formatDueDateOption(value.dateString)}
                                                </span>
                                            </span>
                                        </span>
                                        {isActive ? (
                                            <Check size={14} className="text-gray-700" />
                                        ) : null}
                                    </DropdownMenu.Item>
                                );
                            })}
                        </DropdownMenu.SubContent>
                    </DropdownMenu.Sub>

                    {(showViewButton || showDeleteButton) && (
                        <div className="my-1 border-t border-gray-100" />
                    )}

                    {showViewButton && onView && (
                        <DropdownMenu.Item
                            onSelect={() => {
                                closeMenu();
                                onView();
                            }}
                            className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-gray-700 outline-none hover:cursor-pointer focus:bg-gray-50"
                        >
                            <SquareArrowOutUpRight size={15} /> View
                        </DropdownMenu.Item>
                    )}

                    {showDeleteButton && onDelete && (
                        <DropdownMenu.Item
                            onSelect={() => {
                                closeMenu();
                                onDelete();
                            }}
                            className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 outline-none hover:cursor-pointer focus:bg-red-50"
                        >
                            <Trash size={15} /> Delete
                        </DropdownMenu.Item>
                    )}
                </DropdownMenu.Content>
            </DropdownMenu.Portal>
        </DropdownMenu.Root>
    );
};
