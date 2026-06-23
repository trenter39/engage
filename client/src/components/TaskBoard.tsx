import { useMemo, useState } from 'react';
import { Plus, CircleUserRound } from 'lucide-react';
import { DragDropContext, Droppable, type DropResult } from '@hello-pangea/dnd';
import { TaskCard } from './TaskCard';
import { CreateTaskModal } from './modals/task';
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from './modals/task/taskModalOptions';
import { buildTaskGroups } from '../utils/taskView';
import { type TaskBoardProps } from './types';
import { type TaskPriority, type TaskStatus } from '../types/domain';

const STATUS_ICON_BY_VALUE = Object.fromEntries(
    STATUS_OPTIONS.map((option) => [option.value, option.icon])
);
const PRIORITY_ICON_BY_VALUE = Object.fromEntries(
    PRIORITY_OPTIONS.map((option) => [option.value, option.icon])
);

const getInitials = (name: string): string => {
    return name
        .split(' ')
        .map((part) => part.charAt(0).toUpperCase())
        .join('')
        .slice(0, 2);
};

const InitialsCircle = ({ initials }: { initials: string }) => (
    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-gray-300 text-center text-[9px] font-semibold text-gray-800">
        {initials}
    </div>
);

export const TaskBoard = ({
    tasks,
    projectId,
    workspaceId,
    assignees,
    isAssigneesLoading,
    groupBy,
    sortBy,
    sortDirection,
    onTaskCreated,
    onTaskUpdated,
    onTaskDeleted,
    onDragEnd,
    allowCreateTask = true,
}: TaskBoardProps) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedStatus, setSelectedStatus] = useState<TaskStatus>('todo');
    const [selectedPriority, setSelectedPriority] = useState<TaskPriority>('none');
    const [selectedAssigneeId, setSelectedAssigneeId] = useState<number | null>(null);

    const groups = useMemo(
        () => buildTaskGroups(tasks, groupBy, sortBy, sortDirection),
        [tasks, groupBy, sortBy, sortDirection]
    );

    const getGroupIcon = (value: string) => {
        if (groupBy === 'status') {
            return STATUS_ICON_BY_VALUE[value as TaskStatus] ?? STATUS_OPTIONS[0].icon;
        }

        if (groupBy === 'priority') {
            return PRIORITY_ICON_BY_VALUE[value] ?? PRIORITY_OPTIONS[0].icon;
        }

        return CircleUserRound;
    };

    const openCreateModal = (groupValue: string) => {
        setSelectedStatus(groupBy === 'status' ? (groupValue as TaskStatus) : 'todo');
        setSelectedPriority(groupBy === 'priority' ? (groupValue as TaskPriority) : 'none');
        setSelectedAssigneeId(
            groupBy === 'assignee' && groupValue !== 'assignee:unassigned'
                ? Number(groupValue.split(':')[1])
                : null
        );
        setIsModalOpen(true);
    };

    const handleBoardDragEnd = async (result: DropResult) => {
        if (groupBy !== 'status' && groupBy !== 'priority' && groupBy !== 'assignee') return;
        await onDragEnd(result);
    };

    return (
        <div className="flex h-full min-h-0 flex-col">
            <DragDropContext onDragEnd={handleBoardDragEnd}>
                <div className="flex h-full min-h-0 items-start gap-4 overflow-x-auto pb-0s">
                    {groups.map((group) => {
                        const isAssignedUser =
                            groupBy === 'assignee' && group.value !== 'assignee:unassigned';
                        const GroupIcon = getGroupIcon(group.value);
                        return (
                            <div
                                key={group.key}
                                className="flex max-h-full w-87.5 shrink-0 min-h-0 flex-col"
                            >
                                {/* Column Header */}
                                <div className="mb-4 flex items-center justify-between rounded-lg border border-gray-200 p-3">
                                    <div className="flex items-center gap-2">
                                        {isAssignedUser ? (
                                            <InitialsCircle initials={getInitials(group.label)} />
                                        ) : (
                                            <GroupIcon size={16} className="text-gray-500" />
                                        )}
                                        <h3 className="text-sm font-medium text-black">
                                            {group.label}
                                        </h3>
                                        <span className="text-sm text-gray-500">
                                            {group.tasks.length}
                                        </span>
                                    </div>

                                    {allowCreateTask && projectId ? (
                                        <button
                                            onClick={() => openCreateModal(group.value)}
                                            className="text-gray-500 transition-colors hover:cursor-pointer hover:text-black"
                                        >
                                            <Plus size={16} />
                                        </button>
                                    ) : null}
                                </div>

                                {/* Column Body */}
                                <div className="flex-1 min-h-0 overflow-y-auto rounded-xl bg-[#f4f4f5] p-4">
                                    <Droppable
                                        droppableId={groupBy === 'status' ? group.value : group.key}
                                    >
                                        {(provided) => (
                                            <div
                                                ref={provided.innerRef}
                                                {...provided.droppableProps}
                                                className="h-full min-h-37.5 space-y-3"
                                            >
                                                {group.tasks.map((task, index) => (
                                                    <TaskCard
                                                        key={task.id}
                                                        task={task}
                                                        index={index}
                                                        onUpdated={onTaskUpdated}
                                                        onDeleted={onTaskDeleted}
                                                        workspaceId={workspaceId}
                                                        projectId={projectId}
                                                        assignees={assignees}
                                                        isAssigneesLoading={isAssigneesLoading}
                                                        isDragDisabled={
                                                            groupBy !== 'status' &&
                                                            groupBy !== 'priority' &&
                                                            groupBy !== 'assignee'
                                                        }
                                                    />
                                                ))}
                                                {provided.placeholder}
                                            </div>
                                        )}
                                    </Droppable>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </DragDropContext>

            {allowCreateTask && projectId ? (
                <CreateTaskModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    projectId={projectId}
                    workspaceId={workspaceId}
                    initialStatus={selectedStatus}
                    initialPriority={selectedPriority}
                    initialAssigneeId={selectedAssigneeId}
                    onCreated={onTaskCreated}
                />
            ) : null}
        </div>
    );
};
