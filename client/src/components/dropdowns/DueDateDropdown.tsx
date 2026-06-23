import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check, Calendar, CalendarX } from 'lucide-react';
import { type ReactNode } from 'react';
import { type Task } from '../../types/domain';
import { DUE_DATE_OPTIONS } from '../modals/task/taskModalOptions';

interface DueDateDropdownProps {
    task: Task;
    isUpdatingField: boolean;
    formatDueDateOption: (dateString: string) => string;
    onSelectDate: (dateString: string) => void;
    onOpenDatePicker: () => void;
    trigger: ReactNode;
}

export const DueDateDropdown = ({
    task,
    isUpdatingField,
    formatDueDateOption,
    onSelectDate,
    onOpenDatePicker,
    trigger,
}: DueDateDropdownProps) => {
    void isUpdatingField;

    return (
        <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>

            <DropdownMenu.Portal>
                <DropdownMenu.Content
                    sideOffset={6}
                    align="start"
                    onClick={(e) => e.stopPropagation()}
                    className="z-20 w-52 overflow-hidden rounded-xl border border-gray-200 bg-white p-1 shadow-[0_16px_50px_rgba(15,23,42,0.14)]"
                >
                    <DropdownMenu.Item
                        onSelect={onOpenDatePicker}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100"
                    >
                        <span className="flex items-start gap-2 text-gray-800">
                            <Calendar size={15} className="mt-0.5 text-gray-500" />
                            <span className="flex flex-col leading-tight">
                                <span>Custom</span>
                                <span className="text-xs text-gray-500">Pick a specific date</span>
                            </span>
                        </span>
                    </DropdownMenu.Item>

                    <DropdownMenu.Item
                        onSelect={() => onSelectDate('')}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors hover:cursor-pointer focus:bg-gray-100"
                    >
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

                        return (
                            <DropdownMenu.Item
                                key={option.label}
                                onSelect={() => onSelectDate(value.dateString)}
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
                            </DropdownMenu.Item>
                        );
                    })}
                </DropdownMenu.Content>
            </DropdownMenu.Portal>
        </DropdownMenu.Root>
    );
};
