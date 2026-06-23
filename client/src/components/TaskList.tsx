import { useMemo, useState } from 'react';
import { Plus, CircleUserRound } from 'lucide-react';
import { type TaskPriority, type TaskStatus, type Task } from '../types/domain';
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from './modals/task/taskModalOptions';
import { CreateTaskModal } from './modals/task';
import { TaskRow } from './TaskRow';
import {
    type TaskGroupBy,
    type TaskSortBy,
    type TaskSortDirection,
    buildTaskGroups,
} from '../utils/taskView';
import { type WorkspaceAssigneeOption } from './modals/task/taskModalOptions';

type TaskListProps = {
    tasks: Task[];
    projectId?: number;
    workspaceId: number | null;
    assignees: WorkspaceAssigneeOption[];
    isAssigneesLoading: boolean;
    groupBy: TaskGroupBy;
    sortBy: TaskSortBy;
    sortDirection: TaskSortDirection;
    onTaskCreated: (task: Task) => void;
    onTaskUpdated: (updatedTask: Task) => void;
    onTaskDeleted: (taskId: number) => void;
    allowCreateTask?: boolean;
};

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

export const TaskList = ({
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
    allowCreateTask = true,
}: TaskListProps) => {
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

    return (
        <div className="flex min-h-0 flex-col gap-4">
            {groups.map((group) => {
                const isAssignedUser =
                    groupBy === 'assignee' && group.value !== 'assignee:unassigned';
                const GroupIcon = getGroupIcon(group.value);

                return (
                    <section
                        key={group.key}
                        className="overflow-hidden rounded-lg border border-gray-200 bg-[#f4f4f5]"
                    >
                        <div className="flex items-center justify-between border-b border-gray-200 bg-white p-3">
                            <div className="flex items-center gap-2">
                                {isAssignedUser ? (
                                    <InitialsCircle initials={getInitials(group.label)} />
                                ) : (
                                    <GroupIcon size={16} className="text-gray-500" />
                                )}
                                <h3 className="text-sm font-semibold text-black">{group.label}</h3>
                                <span className="text-sm text-gray-500">{group.tasks.length}</span>
                            </div>

                            {allowCreateTask && projectId ? (
                                <button
                                    type="button"
                                    onClick={() => openCreateModal(group.value)}
                                    className="text-gray-500 transition-colors hover:cursor-pointer hover:text-black"
                                >
                                    <Plus size={16} />
                                </button>
                            ) : null}
                        </div>

                        <div className="space-y-3 p-4">
                            {group.tasks.map((task) => (
                                <TaskRow
                                    key={task.id}
                                    task={task}
                                    workspaceId={workspaceId}
                                    projectId={projectId}
                                    assignees={assignees}
                                    isAssigneesLoading={isAssigneesLoading}
                                    onUpdated={onTaskUpdated}
                                    onDeleted={onTaskDeleted}
                                />
                            ))}
                        </div>
                    </section>
                );
            })}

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
