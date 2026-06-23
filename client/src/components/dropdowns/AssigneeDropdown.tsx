import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check, CircleUserRound } from 'lucide-react';
import { useCallback } from 'react';
import { type ReactNode } from 'react';
import { type WorkspaceAssigneeOption } from '../modals/task/taskModalOptions';
import { type Task } from '../../types/domain';

interface AssigneeDropdownProps {
    task: Task;
    assignees: WorkspaceAssigneeOption[];
    isAssigneesLoading: boolean;
    isUpdatingField: boolean;
    onSelect: (assigneeId: number | null) => void;
    trigger: ReactNode;
}

export const AssigneeDropdown = ({
    task,
    assignees,
    isAssigneesLoading,
    isUpdatingField,
    onSelect,
    trigger,
}: AssigneeDropdownProps) => {
    void isUpdatingField;

    const getAssigneeInitials = useCallback((name: string | null | undefined): string => {
        if (!name) return 'U';
        return (
            name
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase())
                .join('') || 'U'
        );
    }, []);

    return (
        <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>

            <DropdownMenu.Portal>
                <DropdownMenu.Content
                    sideOffset={6}
                    align="start"
                    onClick={(e) => e.stopPropagation()}
                    className="z-20 w-56 overflow-hidden rounded-xl border border-gray-200 bg-white p-1 shadow-xl"
                >
                    <DropdownMenu.Item
                        onSelect={() => onSelect(null)}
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
                        <p className="px-3 py-2 text-xs text-gray-500">Loading assignees...</p>
                    ) : (
                        assignees.map((assignee) => (
                            <DropdownMenu.Item
                                key={assignee.id}
                                onSelect={() => onSelect(assignee.id)}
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
                </DropdownMenu.Content>
            </DropdownMenu.Portal>
        </DropdownMenu.Root>
    );
};
