import { Draggable } from '@hello-pangea/dnd';
import { useState } from 'react';
import { CalendarX, CircleUserRound, MoreHorizontal } from 'lucide-react';
import { type TaskCardProps } from './types';
import { useTaskActions } from '../hooks/useTaskActions';
import { StatusDropdown } from './dropdowns/StatusDropdown';
import { PriorityDropdown } from './dropdowns/PriorityDropdown';
import { AssigneeDropdown } from './dropdowns/AssigneeDropdown';
import { DueDateDropdown } from './dropdowns/DueDateDropdown';
import { DatePickerModal } from './modals/task/DatePickerModal';
import { TaskContextMenu } from './dropdowns/TaskContextMenu';
import { DeleteTaskModal } from './modals/task/DeleteTaskModal';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from './modals/task/taskModalOptions';

export const TaskCard = ({
    task,
    index,
    onUpdated,
    onDeleted,
    workspaceId,
    projectId,
    assignees,
    isAssigneesLoading,
    isDragDisabled = false,
}: TaskCardProps) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

    const {
        isDatePickerOpen,
        setIsDatePickerOpen,
        isUpdatingField,
        priorityStyles,
        createdDate,
        projectKeyDisplay,
        getAssigneeInitials,
        formatDueDateOption,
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

    const statusOption =
        STATUS_OPTIONS.find((opt) => opt.value === task.status) ?? STATUS_OPTIONS[0];
    const priorityOption =
        PRIORITY_OPTIONS.find((opt) => opt.value === task.priority) ?? PRIORITY_OPTIONS[0];
    const StatusIcon = statusOption.icon;

    return (
        <>
            <Draggable
                draggableId={task.id.toString()}
                index={index}
                isDragDisabled={isDragDisabled}
            >
                {(provided) => (
                    <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        {...provided.dragHandleProps}
                        onClick={handleNavigate}
                        className="bg-white p-4 rounded-xl shadow-sm cursor-default border border-gray-200/60 hover:border-gray-300 hover:bg-gray-50 transition-colors"
                    >
                        <div className="flex justify-between items-start mb-1.5">
                            <div className="flex items-center gap-2 mb-2">
                                <StatusDropdown
                                    task={task}
                                    isUpdatingField={isUpdatingField}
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

                                <span className="text-xs font-bold text-gray-700 bg-gray-100 px-2 py-1 rounded">
                                    {projectKeyDisplay}
                                </span>

                                <PriorityDropdown
                                    task={task}
                                    isUpdatingField={isUpdatingField}
                                    trigger={
                                        <button
                                            type="button"
                                            disabled={isUpdatingField}
                                            onClick={(event) => event.stopPropagation()}
                                            className={`inline-flex items-center gap-1 text-xs font-bold uppercase px-2 py-1 rounded hover:cursor-pointer ${priorityStyles[task.priority]} disabled:opacity-50`}
                                        >
                                            {priorityOption.label}
                                        </button>
                                    }
                                    onSelect={(priority) => updateTaskField({ priority })}
                                    priorityStyles={priorityStyles}
                                />

                                <AssigneeDropdown
                                    task={task}
                                    assignees={assignees}
                                    isAssigneesLoading={isAssigneesLoading}
                                    isUpdatingField={isUpdatingField}
                                    trigger={
                                        <button
                                            type="button"
                                            disabled={isUpdatingField}
                                            onClick={(event) => event.stopPropagation()}
                                            className="inline-flex items-center gap-1 rounded-full hover:cursor-pointer disabled:opacity-50"
                                        >
                                            {task.assigneeId && task.assigneeName ? (
                                                <div className="w-6 h-6 rounded-full bg-gray-300 text-gray-800 flex items-center justify-center text-[10px] font-semibold shrink-0">
                                                    {getAssigneeInitials(task.assigneeName)}
                                                </div>
                                            ) : (
                                                <CircleUserRound
                                                    size={18}
                                                    className="text-gray-400"
                                                />
                                            )}
                                        </button>
                                    }
                                    onSelect={(assigneeId) => updateTaskField({ assigneeId })}
                                />
                            </div>

                            <TaskContextMenu
                                task={task}
                                isMenuOpen={isMenuOpen}
                                onMenuOpenChange={setIsMenuOpen}
                                assignees={assignees}
                                isAssigneesLoading={isAssigneesLoading}
                                statusOption={statusOption}
                                priorityOption={priorityOption}
                                priorityStyles={priorityStyles}
                                formatDueDateOption={formatDueDateOption}
                                getAssigneeInitials={getAssigneeInitials}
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
                                onStatusSelect={(status) => updateTaskField({ status })}
                                onPrioritySelect={(priority) => updateTaskField({ priority })}
                                onAssigneeSelect={(assigneeId) => updateTaskField({ assigneeId })}
                                onDueDateSelect={(dateString) =>
                                    updateTaskField({ dueDate: dateString ? dateString : null })
                                }
                                onOpenDatePicker={() => setIsDatePickerOpen(true)}
                                onView={handleNavigate}
                                onDelete={() => setIsDeleteModalOpen(true)}
                                showViewButton={true}
                                showDeleteButton={true}
                            />
                        </div>

                        {/* Title */}
                        <div>
                            <h4 className="font-semibold text-black text-sm line-clamp-2 mb-1.5">
                                {task.title}
                            </h4>

                            {task.description && (
                                <p className="text-sm text-gray-500 line-clamp-2 mb-1.5">
                                    {task.description}
                                </p>
                            )}

                            <div className="flex items-center justify-between text-sm text-gray-500">
                                <span>Created {createdDate}</span>
                                <DueDateDropdown
                                    task={task}
                                    isUpdatingField={isUpdatingField}
                                    formatDueDateOption={formatDueDateOption}
                                    trigger={
                                        <button
                                            type="button"
                                            disabled={isUpdatingField}
                                            onClick={(event) => event.stopPropagation()}
                                            className="inline-flex items-center gap-1 font-medium text-[#5B5B5B] hover:text-black hover:cursor-pointer disabled:opacity-50"
                                        >
                                            <span>
                                                {task.dueDate
                                                    ? new Date(task.dueDate).toLocaleDateString(
                                                          'en-US',
                                                          { month: 'short', day: '2-digit' }
                                                      )
                                                    : 'No date'}
                                            </span>
                                            <CalendarX size={14} />
                                        </button>
                                    }
                                    onSelectDate={(dateString) =>
                                        updateTaskField({ dueDate: dateString ? dateString : null })
                                    }
                                    onOpenDatePicker={() => setIsDatePickerOpen(true)}
                                />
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
