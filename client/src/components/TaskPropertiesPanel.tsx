import {
    Calendar, CircleUserRound, MoreVertical
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { type Task } from '../types/domain';
import { type WorkspaceAssigneeOption, STATUS_OPTIONS, PRIORITY_OPTIONS } from './modals/task/taskModalOptions';
import { DatePickerModal } from './modals/task/DatePickerModal';
import { StatusDropdown } from './dropdowns/StatusDropdown';
import { PriorityDropdown } from './dropdowns/PriorityDropdown';
import { AssigneeDropdown } from './dropdowns/AssigneeDropdown';
import { DueDateDropdown } from './dropdowns/DueDateDropdown';
import { TaskContextMenu } from './dropdowns/TaskContextMenu';
import { DeleteTaskModal } from './modals/task/DeleteTaskModal';

interface TaskPropertiesPanelProps {
    task: Task;
    assignees: WorkspaceAssigneeOption[];
    isUpdating: boolean;
    onUpdate: (field: string, value: unknown) => Promise<void>;
    onDelete: () => Promise<void>;
}

export const TaskPropertiesPanel = ({ task, assignees, isUpdating, onUpdate, onDelete }: TaskPropertiesPanelProps) => {
    const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

    const dateFormatter = useMemo(
        () => new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: '2-digit' }),
        []
    );

    const priorityStyles: Record<Task['priority'], string> = {
        none: 'bg-gray-100 text-gray-600',
        low: 'bg-green-100 text-green-700',
        medium: 'bg-yellow-100 text-yellow-700',
        high: 'bg-red-100 text-red-700',
    };

    const statusOption = STATUS_OPTIONS.find((opt) => opt.value === task.status) ?? STATUS_OPTIONS[0];
    const priorityOption = PRIORITY_OPTIONS.find((opt) => opt.value === task.priority) ?? PRIORITY_OPTIONS[0];
    const assignee = assignees.find((a) => a.id === task.assigneeId) ?? null;
    const StatusIcon = statusOption.icon;
    const PriorityIcon = priorityOption.icon;

    const getAssigneeInitials = useCallback((name: string | null | undefined): string => {
        if (!name) return 'U';
        return name
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase())
            .join('') || 'U';
    }, []);

    const handleUpdateField = useCallback(
        async (field: string, value: unknown) => {
            await onUpdate(field, value);
        },
        [onUpdate]
    );

    const handleDeleteRequest = () => {
        setIsDeleteModalOpen(true);
    };

    const handleDeleteConfirm = async () => {
        await onDelete();
    };

    const handleDateSelect = async (dateString: string) => {
        setIsDatePickerOpen(false);
        await handleUpdateField('dueDate', dateString ? dateString : null);
    };

    const formatDueDateOption = (dateString: string) => {
        try {
            return new Date(dateString).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
        } catch {
            return dateString;
        }
    };

    const actionTrigger = (
        <button
            type="button"
            disabled={isUpdating}
            onClick={(event) => event.stopPropagation()}
            className="shrink-0 px-3 py-2 border border-gray-200 rounded-full text-[#5B5B5B] transition-colors hover:cursor-pointer hover:text-black disabled:cursor-not-allowed disabled:opacity-50 md:border-0"
            aria-label="Task properties menu">
            <MoreVertical size={14} />
        </button>
    );

    const statusTrigger = (
        <button
            type="button"
            disabled={isUpdating}
            onClick={(event) => event.stopPropagation()}
            className="flex items-center gap-1.5 rounded-full bg-white border border-gray-200 px-3 py-2 text-sm font-medium text-gray-900 hover:cursor-pointer hover:border-gray-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50">
            <StatusIcon size={14} className="text-gray-500" />
            <span>{statusOption.label}</span>
        </button>
    );

    const priorityTrigger = (
        <button
            type="button"
            disabled={isUpdating}
            onClick={(event) => event.stopPropagation()}
            className={`flex items-center gap-1.5 rounded-full bg-white border border-gray-200 px-3 py-2 text-sm font-medium text-gray-900 hover:cursor-pointer hover:border-gray-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50`}>
            <PriorityIcon size={14} />
            <span>{priorityOption.label}</span>
        </button>
    );

    const assigneeTrigger = (
        <button
            type="button"
            disabled={isUpdating}
            onClick={(event) => event.stopPropagation()}
            title={task.assigneeName ?? 'Unassigned'}
            className="flex items-center gap-1.5 rounded-full bg-white border border-gray-200 px-3 py-2 text-sm font-medium text-gray-900 hover:cursor-pointer hover:border-gray-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50">
            {assignee ? (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gray-300 text-[10px] font-semibold text-gray-800">
                    {getAssigneeInitials(assignee.name)}
                </span>
            ) : (
                <CircleUserRound size={14} />
            )}
            <span className="max-w-36 truncate">{assignee?.name ?? 'Unassigned'}</span>
        </button>
    );

    const dueDateTrigger = (
        <button
            type="button"
            disabled={isUpdating}
            onClick={(event) => event.stopPropagation()}
            title={task.dueDate ? `Due ${task.dueDate}` : 'No due date'}
            className="flex items-center gap-1.5 rounded-full bg-white border border-gray-200 px-3 py-2 text-sm font-medium text-gray-900 hover:cursor-pointer hover:border-gray-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50">
            <Calendar size={14} className="text-gray-500" />
            <span>{task.dueDate ? dateFormatter.format(new Date(task.dueDate)) : 'No due date'}</span>
        </button>
    );

    return (
        <>
            <div className="w-full flex flex-col p-3 md:w-85">
                <div className="p-3 hidden items-center justify-between gap-3 md:flex mb-2">
                    <h2 className="text-base font-medium">Task properties</h2>
                    <TaskContextMenu
                        task={task}
                        assignees={assignees}
                        isAssigneesLoading={false}
                        statusOption={statusOption}
                        priorityOption={priorityOption}
                        priorityStyles={priorityStyles}
                        formatDueDateOption={formatDueDateOption}
                        getAssigneeInitials={getAssigneeInitials}
                        trigger={actionTrigger}
                        onStatusSelect={(status) => handleUpdateField('status', status)}
                        onPrioritySelect={(priority) => handleUpdateField('priority', priority)}
                        onAssigneeSelect={(assigneeId) => handleUpdateField('assigneeId', assigneeId)}
                        onDueDateSelect={(dateString) => handleDateSelect(dateString)}
                        onOpenDatePicker={() => setIsDatePickerOpen(true)}
                        onDelete={handleDeleteRequest}
                        showViewButton={false}
                        showDeleteButton={true}
                    />
                </div>

                <div className="flex items-start justify-between gap-3 md:hidden">
                    <div className="flex min-w-0 flex-1 flex-wrap gap-2">
                        <StatusDropdown
                            task={task}
                            isUpdatingField={isUpdating}
                            trigger={statusTrigger}
                            onSelect={(status) => handleUpdateField('status', status)}
                        />

                        <PriorityDropdown
                            task={task}
                            isUpdatingField={isUpdating}
                            trigger={priorityTrigger}
                            onSelect={(priority) => handleUpdateField('priority', priority)}
                            priorityStyles={priorityStyles}
                        />

                        <AssigneeDropdown
                            task={task}
                            assignees={assignees}
                            isAssigneesLoading={false}
                            isUpdatingField={isUpdating}
                            trigger={assigneeTrigger}
                            onSelect={(assigneeId) => handleUpdateField('assigneeId', assigneeId)}
                        />

                        <DueDateDropdown
                            task={task}
                            isUpdatingField={isUpdating}
                            formatDueDateOption={formatDueDateOption}
                            trigger={dueDateTrigger}
                            onSelectDate={(dateString) => handleDateSelect(dateString)}
                            onOpenDatePicker={() => setIsDatePickerOpen(true)}
                        />

                        <TaskContextMenu
                            task={task}
                            assignees={assignees}
                            isAssigneesLoading={false}
                            statusOption={statusOption}
                            priorityOption={priorityOption}
                            priorityStyles={priorityStyles}
                            formatDueDateOption={formatDueDateOption}
                            getAssigneeInitials={getAssigneeInitials}
                            trigger={actionTrigger}
                            onStatusSelect={(status) => handleUpdateField('status', status)}
                            onPrioritySelect={(priority) => handleUpdateField('priority', priority)}
                            onAssigneeSelect={(assigneeId) => handleUpdateField('assigneeId', assigneeId)}
                            onDueDateSelect={(dateString) => handleDateSelect(dateString)}
                            onOpenDatePicker={() => setIsDatePickerOpen(true)}
                            onDelete={handleDeleteRequest}
                            showViewButton={false}
                            showDeleteButton={true}
                        />
                    </div>
                </div>

                <div className="hidden flex-col gap-3 border border-gray-200 rounded-lg px-4 py-3 md:flex">
                    <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-medium">Status</span>
                        <StatusDropdown
                            task={task}
                            isUpdatingField={isUpdating}
                            trigger={statusTrigger}
                            onSelect={(status) => handleUpdateField('status', status)}
                        />
                    </div>

                    <div className="h-px bg-gray-200 my-1" />

                    <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-medium">Priority</span>
                        <PriorityDropdown
                            task={task}
                            isUpdatingField={isUpdating}
                            trigger={priorityTrigger}
                            onSelect={(priority) => handleUpdateField('priority', priority)}
                            priorityStyles={priorityStyles}
                        />
                    </div>

                    <div className="h-px bg-gray-200 my-1" />

                    <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-medium">Assignee</span>
                        <AssigneeDropdown
                            task={task}
                            assignees={assignees}
                            isAssigneesLoading={false}
                            isUpdatingField={isUpdating}
                            trigger={assigneeTrigger}
                            onSelect={(assigneeId) => handleUpdateField('assigneeId', assigneeId)}
                        />
                    </div>

                    <div className="h-px bg-gray-200 my-1" />

                    <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-medium">Due date</span>
                        <DueDateDropdown
                            task={task}
                            isUpdatingField={isUpdating}
                            formatDueDateOption={formatDueDateOption}
                            trigger={dueDateTrigger}
                            onSelectDate={(dateString) => handleDateSelect(dateString)}
                            onOpenDatePicker={() => setIsDatePickerOpen(true)}
                        />
                    </div>
                </div>
            </div>

            <DatePickerModal
                isOpen={isDatePickerOpen}
                onClose={() => setIsDatePickerOpen(false)}
                onSelect={handleDateSelect}
                initialDate={task.dueDate ? task.dueDate.slice(0, 10) : undefined}
            />

            <DeleteTaskModal
                isOpen={isDeleteModalOpen}
                taskTitle={task.title}
                taskKey={task.projectKeyPrefix && task.taskNumber ? `${task.projectKeyPrefix}-${task.taskNumber}` : '-'}
                onClose={() => setIsDeleteModalOpen(false)}
                onDelete={handleDeleteConfirm}
            />
        </>
    );
};
