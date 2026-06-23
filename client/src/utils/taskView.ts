import { type Task, type TaskPriority, type TaskStatus } from '../types/domain';

export type TaskGroupBy = 'status' | 'priority' | 'assignee';
export type TaskSortBy = 'createdAt' | 'dueDate' | 'priority' | 'title' | 'assignee';
export type TaskSortDirection = 'asc' | 'desc';

export type TaskGroup = {
    key: string;
    label: string;
    value: string;
    statusForCreate: TaskStatus;
    tasks: Task[];
};

const STATUS_ORDER: TaskStatus[] = ['todo', 'in_progress', 'done'];
const PRIORITY_ORDER: TaskPriority[] = ['high', 'medium', 'low', 'none'];

const PRIORITY_RANK: Record<TaskPriority, number> = {
    high: 4,
    medium: 3,
    low: 2,
    none: 1,
};

const STATUS_LABELS: Record<TaskStatus, string> = {
    todo: 'Todo',
    in_progress: 'In Progress',
    done: 'Done',
};

const PRIORITY_LABELS: Record<TaskPriority, string> = {
    high: 'High',
    medium: 'Medium',
    low: 'Low',
    none: 'No priority',
};

export { STATUS_LABELS, PRIORITY_LABELS };

const compareText = (left: string, right: string, direction: TaskSortDirection) => {
    const normalizedLeft = left.toLowerCase();
    const normalizedRight = right.toLowerCase();
    const compared = normalizedLeft.localeCompare(normalizedRight);

    return direction === 'asc' ? compared : -compared;
};

const compareNumber = (left: number, right: number, direction: TaskSortDirection) => {
    if (left === right) return 0;
    return direction === 'asc' ? left - right : right - left;
};

const getUtcTime = (value: string | undefined) => {
    if (!value) return null;
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : parsed;
};

const getAssigneeLabel = (task: Task) => {
    const name = task.assigneeName?.trim();
    return name && name.length > 0 ? name : 'Unassigned';
};

const sortByField = (tasks: Task[], sortBy: TaskSortBy, sortDirection: TaskSortDirection) => {
    return [...tasks].sort((left, right) => {
        if (sortBy === 'createdAt') {
            const leftTime = getUtcTime(left.createdAt) ?? 0;
            const rightTime = getUtcTime(right.createdAt) ?? 0;
            const result = compareNumber(leftTime, rightTime, sortDirection);
            if (result !== 0) return result;
            return left.id - right.id;
        }

        if (sortBy === 'dueDate') {
            const leftTime = getUtcTime(left.dueDate);
            const rightTime = getUtcTime(right.dueDate);

            // Tasks without due date are always placed at the end.
            if (leftTime === null && rightTime === null) return left.id - right.id;
            if (leftTime === null) return 1;
            if (rightTime === null) return -1;

            const result = compareNumber(leftTime, rightTime, sortDirection);
            if (result !== 0) return result;
            return left.id - right.id;
        }

        if (sortBy === 'priority') {
            const leftRank = PRIORITY_RANK[left.priority];
            const rightRank = PRIORITY_RANK[right.priority];
            const result = sortDirection === 'asc' ? leftRank - rightRank : rightRank - leftRank;
            if (result !== 0) return result;
            return left.id - right.id;
        }

        if (sortBy === 'assignee') {
            const leftAssignee = left.assigneeName?.trim() ?? '';
            const rightAssignee = right.assigneeName?.trim() ?? '';
            const leftUnassigned = leftAssignee.length === 0;
            const rightUnassigned = rightAssignee.length === 0;

            // Unassigned stays last regardless of direction.
            if (leftUnassigned && rightUnassigned) return left.id - right.id;
            if (leftUnassigned) return 1;
            if (rightUnassigned) return -1;

            const result = compareText(leftAssignee, rightAssignee, sortDirection);
            if (result !== 0) return result;
            return left.id - right.id;
        }

        const result = compareText(left.title, right.title, sortDirection);
        if (result !== 0) return result;
        return left.id - right.id;
    });
};

const buildStatusGroups = (tasks: Task[]): TaskGroup[] => {
    return STATUS_ORDER.map((status) => {
        const groupTasks = tasks.filter((task) => task.status === status);
        return {
            key: `status:${status}`,
            label: STATUS_LABELS[status],
            value: status,
            statusForCreate: status,
            tasks: groupTasks,
        };
    });
};

const buildPriorityGroups = (tasks: Task[]): TaskGroup[] => {
    return PRIORITY_ORDER.map((priority) => {
        const groupTasks = tasks.filter((task) => task.priority === priority);
        return {
            key: `priority:${priority}`,
            label: PRIORITY_LABELS[priority],
            value: priority,
            statusForCreate: 'todo',
            tasks: groupTasks,
        };
    });
};

const buildAssigneeGroups = (tasks: Task[]): TaskGroup[] => {
    const map = new Map<string, TaskGroup>();

    tasks.forEach((task) => {
        const isUnassigned = !task.assigneeId;
        const key = isUnassigned ? 'assignee:unassigned' : `assignee:${task.assigneeId}`;
        const label = getAssigneeLabel(task);

        if (!map.has(key)) {
            map.set(key, {
                key,
                label,
                value: key,
                statusForCreate: 'todo',
                tasks: [],
            });
        }

        map.get(key)?.tasks.push(task);
    });

    const groups = [...map.values()];
    const assignedGroups = groups
        .filter((group) => group.key !== 'assignee:unassigned')
        .sort((left, right) => left.label.localeCompare(right.label));
    const unassignedGroup = groups.find((group) => group.key === 'assignee:unassigned');

    return unassignedGroup ? [...assignedGroups, unassignedGroup] : assignedGroups;
};

export const buildTaskGroups = (
    tasks: Task[],
    groupBy: TaskGroupBy,
    sortBy: TaskSortBy,
    sortDirection: TaskSortDirection
) => {
    const groups =
        groupBy === 'status'
            ? buildStatusGroups(tasks)
            : groupBy === 'priority'
              ? buildPriorityGroups(tasks)
              : buildAssigneeGroups(tasks);

    return groups
        .map((group) => ({
            ...group,
            tasks: sortByField(group.tasks, sortBy, sortDirection),
        }))
        .filter((group) => group.tasks.length > 0);
};
