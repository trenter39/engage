import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check } from 'lucide-react';
import { type ReactNode } from 'react';
import { type Task } from '../../types/domain';
import { PRIORITY_OPTIONS } from '../modals/task/taskModalOptions';

interface PriorityDropdownProps {
    task: Task;
    isUpdatingField: boolean;
    onSelect: (priority: Task['priority']) => void;
    priorityStyles: Record<Task['priority'], string>;
    trigger: ReactNode;
}

export const PriorityDropdown = ({ task, onSelect, trigger }: PriorityDropdownProps) => {
    return (
        <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>

            <DropdownMenu.Portal>
                <DropdownMenu.Content
                    sideOffset={6}
                    align="start"
                    onClick={(e) => e.stopPropagation()}
                    className="z-20 w-48 overflow-hidden rounded-xl border border-gray-200 bg-white p-1 shadow-[0_16px_50px_rgba(15,23,42,0.14)]"
                >
                    {PRIORITY_OPTIONS.map((option) => {
                        const OptionIcon = option.icon;
                        const isActive = option.value === task.priority;

                        return (
                            <DropdownMenu.Item
                                key={option.value}
                                onSelect={() => onSelect(option.value)}
                                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100"
                            >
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
    );
};
