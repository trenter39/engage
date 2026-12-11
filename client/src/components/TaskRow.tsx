import { useState } from 'react';
import { Calendar, CalendarX2, CircleUserRound, MoreHorizontal } from 'lucide-react';

import { StatusDropdown } from './dropdowns/StatusDropdown';
import { PriorityDropdown } from './dropdowns/PriorityDropdown';
import { AssigneeDropdown } from './dropdowns/AssigneeDropdown';
import { DueDateDropdown } from './dropdowns/DueDateDropdown';
import { TaskContextMenu } from './dropdowns/TaskContextMenu';

import { DatePickerModal } from './modals/task/DatePickerModal';
import { DeleteTaskModal } from './modals/task/DeleteTaskModal';

import UserInitials from './UserInitials';

import { useTaskActions } from '../hooks/useTaskActions';

import { getInitials } from '../utils/nameUtils';
import { getDaysOverdue } from '../utils/dueDate';
import type { Task, WorkspaceAssignee } from '../types/domain';

type TaskRowProps = {
    task: Task;
    workspaceId: number | null;
    projectId?: number;
    assignees: WorkspaceAssignee[];
    isAssigneesLoading: boolean;
    onUpdated: (updatedTask: Task) => void;
    onDeleted: (taskId: number) => void;
};

export const TaskRow = ({
    task,
    workspaceId,
    projectId,
    assignees,
    isAssigneesLoading,
    onUpdated,
    onDeleted,
}: TaskRowProps) => {
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const {
        openMenu,
        setOpenMenu,
        isDatePickerOpen,
        setIsDatePickerOpen,
        isUpdatingField,
        priorityStyles,
        statusOption,
        priorityOption,
        createdDate,
        projectKeyDisplay,
        formatDueDateOption,
        closeMenus,
        updateTaskField,
        handleDelete,
        handleNavigate,
    } = useTaskActions({
        task,
        workspaceId,
        projectId,
        assignees,
        isAssigneesLoading,
        onUpdated,
        onDeleted,
    });

    const daysOverdue = getDaysOverdue(task.dueDate);
    const StatusIcon = statusOption.icon;

    return (
        <>
            <div
                role="button"
                tabIndex={0}
                onClick={handleNavigate}
                onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        handleNavigate();
                    }
                }}
                className="group rounded-lg border border-gray-200/70 bg-white px-4 py-3 shadow-sm transition-all hover:border-gray-300 hover:bg-gray-50"
            >
                <div className="flex min-w-0 flex-nowrap items-center gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div
                            onClick={(event) => event.stopPropagation()}
                            className="inline-flex items-center justify-center"
                        >
                            <StatusDropdown
                                task={task}
                                trigger={
                                    <button
                                        type="button"
                                        disabled={isUpdatingField}
                                        onClick={(event) => event.stopPropagation()}
                                        className="inline-flex items-center gap-1 rounded-full my-1 text-gray-500 hover:text-gray-700 hover:cursor-pointer disabled:opacity-50"
                                    >
                                        <StatusIcon size={16} className="shrink-0" />
                                    </button>
                                }
                                onSelect={(status) => updateTaskField({ status })}
                            />
                        </div>

                        <span className="inline-flex shrink-0 items-center rounded-full bg-gray-100 px-2 py-1 text-[11px] font-bold text-gray-700">
                            {projectKeyDisplay}
                        </span>

                        <h4 className="min-w-0 flex-1 truncate text-[15px] font-semibold leading-tight text-black">
                            {task.title}
                        </h4>
                    </div>

                    <div className="ml-auto flex min-w-0 items-center gap-2">
                        <PriorityDropdown
                            task={task}
                            trigger={
                                <button
                                    type="button"
                                    disabled={isUpdatingField}
                                    onClick={(event) => event.stopPropagation()}
                                    className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold uppercase transition-colors hover:cursor-pointer disabled:opacity-50 ${priorityStyles[task.priority]}`}
                                >
                                    <span>{priorityOption.label}</span>
                                </button>
                            }
                            onSelect={(priority) => updateTaskField({ priority })}
                        />

                        <AssigneeDropdown
                            task={task}
                            assignees={assignees}
                            isAssigneesLoading={isAssigneesLoading}
                            trigger={
                                <button
                                    type="button"
                                    disabled={isUpdatingField}
                                    onClick={(event) => event.stopPropagation()}
                                    title={task.assigneeName ?? 'Unassigned'}
                                    className="hidden md:inline-flex shrink-0 items-center gap-1.5 rounded-full border border-gray-200 bg-white px-2 py-1 text-xs font-medium text-gray-700 transition-colors hover:cursor-pointer hover:border-gray-300 hover:bg-gray-50 disabled:opacity-50"
                                >
                                    {task.assigneeId && task.assigneeName ? (
                                        <UserInitials
                                            initials={getInitials(task.assigneeName)}
                                            size="sm"
                                            avatarColor={task.assigneeAvatarColor}
                                        />
                                    ) : (
                                        <CircleUserRound size={14} />
                                    )}
                                    <span className="max-w-32 truncate">
                                        {task.assigneeName ?? 'Unassigned'}
                                    </span>
                                </button>
                            }
                            onSelect={(assigneeId) => updateTaskField({ assigneeId })}
                        />

                        <DueDateDropdown
                            task={task}
                            formatDueDateOption={formatDueDateOption}
                            trigger={
                                <button
                                    type="button"
                                    disabled={isUpdatingField}
                                    onClick={(event) => event.stopPropagation()}
                                    title={task.dueDate ? `Due ${task.dueDate}` : 'No due date'}
                                    className={`hidden lg:inline-flex shrink-0 items-center gap-1.5 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium transition-colors hover:cursor-pointer hover:border-gray-300 hover:bg-gray-50 disabled:opacity-50 ${
                                        daysOverdue ? 'text-red-600' : 'text-gray-700'
                                    }`}
                                >
                                    {daysOverdue ? (
                                        <CalendarX2 size={13} className="text-red-600" />
                                    ) : (
                                        <Calendar size={13} className="text-gray-500" />
                                    )}
                                    <span className="max-w-28 truncate">
                                        {daysOverdue
                                            ? `${daysOverdue}d overdue`
                                            : task.dueDate
                                            ? new Date(task.dueDate).toLocaleDateString('en-US', {
                                                  month: 'short',
                                                  day: '2-digit',
                                              })
                                            : 'No date'}
                                    </span>
                                </button>
                            }
                            onSelectDate={(dateString) =>
                                updateTaskField({ dueDate: dateString ? dateString : null })
                            }
                            onOpenDatePicker={() => setIsDatePickerOpen(true)}
                        />

                        <span className="hidden shrink-0 text-xs text-gray-500 xl:inline-flex">
                            Created {createdDate}
                        </span>

                        <div onClick={(event) => event.stopPropagation()}>
                            <TaskContextMenu
                                task={task}
                                isMenuOpen={openMenu === 'actions'}
                                onMenuOpenChange={(open) => setOpenMenu(open ? 'actions' : null)}
                                assignees={assignees}
                                isAssigneesLoading={isAssigneesLoading}
                                statusOption={statusOption}
                                priorityOption={priorityOption}
                                formatDueDateOption={formatDueDateOption}
                                trigger={
                                    <button
                                        type="button"
                                        onClick={(event) => event.stopPropagation()}
                                        className="shrink-0 p-1 text-[#5B5B5B] transition-colors hover:cursor-pointer hover:text-black"
                                        aria-label="Task actions"
                                    >
                                        <MoreHorizontal size={15} />
                                    </button>
                                }
                                onStatusSelect={(status) => {
                                    closeMenus();
                                    updateTaskField({ status });
                                }}
                                onPrioritySelect={(priority) => {
                                    closeMenus();
                                    updateTaskField({ priority });
                                }}
                                onAssigneeSelect={(assigneeId) => {
                                    closeMenus();
                                    updateTaskField({ assigneeId });
                                }}
                                onDueDateSelect={(dateString) => {
                                    closeMenus();
                                    updateTaskField({ dueDate: dateString ? dateString : null });
                                }}
                                onOpenDatePicker={() => {
                                    closeMenus();
                                    setIsDatePickerOpen(true);
                                }}
                                onView={() => {
                                    closeMenus();
                                    handleNavigate();
                                }}
                                onDelete={() => setIsDeleteModalOpen(true)}
                                showViewButton={true}
                                showDeleteButton={true}
                            />
                        </div>
                    </div>
                </div>
            </div>

            <DatePickerModal
                isOpen={isDatePickerOpen}
                onClose={() => setIsDatePickerOpen(false)}
                onSelect={(dateString) => {
                    setIsDatePickerOpen(false);
                    updateTaskField({ dueDate: dateString });
                }}
                initialDate={task.dueDate ? task.dueDate.slice(0, 10) : undefined}
            />

            <DeleteTaskModal
                isOpen={isDeleteModalOpen}
                taskTitle={task.title}
                taskKey={projectKeyDisplay}
                onClose={() => setIsDeleteModalOpen(false)}
                onDelete={handleDelete}
            />
        </>
    );
};
