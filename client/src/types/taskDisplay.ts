import type { Task } from './domain';

export type ViewMode = 'board' | 'list';
export type TaskGroupBy = 'status' | 'priority' | 'assignee';
export type TaskSortBy = 'createdAt' | 'dueDate' | 'priority' | 'title' | 'assignee';
export type TaskSortDirection = 'asc' | 'desc';
export type CompletedTasksFilter = 'all' | 'past_day' | 'past_week' | 'past_month' | 'none';

export type DisplaySettings = {
    viewMode: ViewMode;
    groupBy: TaskGroupBy;
    sortBy: TaskSortBy;
    sortDirection: TaskSortDirection;
    completedTasks: CompletedTasksFilter;
    selectedProjectId?: number | null;
};

export type ProjectViewSettings = {
    viewMode: ViewMode;
    groupBy: TaskGroupBy;
    sortBy: TaskSortBy;
    sortDirection: TaskSortDirection;
    completedTasks: CompletedTasksFilter;
};

export const DEFAULT_SETTINGS: ProjectViewSettings = {
    viewMode: 'board',
    groupBy: 'status',
    sortBy: 'priority',
    sortDirection: 'desc',
    completedTasks: 'all',
};

export const GROUP_BY_OPTIONS: Array<{ value: TaskGroupBy; label: string }> = [
    { value: 'status', label: 'Status' },
    { value: 'priority', label: 'Priority' },
    { value: 'assignee', label: 'Assignee' },
];

export const SORT_BY_OPTIONS: Array<{ value: TaskSortBy; label: string }> = [
    { value: 'createdAt', label: 'Created date' },
    { value: 'dueDate', label: 'Due date' },
    { value: 'priority', label: 'Priority' },
    { value: 'title', label: 'Title' },
    { value: 'assignee', label: 'Assignee' },
];

export const COMPLETED_TASK_OPTIONS: Array<{ value: CompletedTasksFilter; label: string }> = [
    { value: 'all', label: 'All' },
    { value: 'past_day', label: 'Past day' },
    { value: 'past_week', label: 'Past week' },
    { value: 'past_month', label: 'Past month' },
    { value: 'none', label: 'None' },
];

export const GROUP_BY_LABEL_BY_VALUE = Object.fromEntries(
    GROUP_BY_OPTIONS.map((option) => [option.value, option.label])
) as Record<TaskGroupBy, string>;

export const SORT_BY_LABEL_BY_VALUE = Object.fromEntries(
    SORT_BY_OPTIONS.map((option) => [option.value, option.label])
) as Record<TaskSortBy, string>;

export const COMPLETED_TASK_LABEL_BY_VALUE = Object.fromEntries(
    COMPLETED_TASK_OPTIONS.map((option) => [option.value, option.label])
) as Record<CompletedTasksFilter, string>;

export const COMPLETED_TASK_WINDOW_MS: Record<
    Exclude<CompletedTasksFilter, 'all' | 'none'>,
    number
> = {
    past_day: 24 * 60 * 60 * 1000,
    past_week: 7 * 24 * 60 * 60 * 1000,
    past_month: 30 * 24 * 60 * 60 * 1000,
};

export const filterTasksByCompletion = (tasks: Task[], completedTasks: CompletedTasksFilter) => {
    if (completedTasks === 'all') {
        return tasks;
    }

    const now = Date.now();
    const cutoffTime =
        completedTasks === 'none' ? null : now - COMPLETED_TASK_WINDOW_MS[completedTasks];

    return tasks.filter((task) => {
        const resolvedAtTime = task.resolvedAt ? Date.parse(task.resolvedAt) : null;
        const isCompleted = task.status === 'done' || resolvedAtTime !== null;

        if (!isCompleted) {
            return true;
        }

        if (completedTasks === 'none') {
            return false;
        }

        if (resolvedAtTime === null || cutoffTime === null) {
            return false;
        }

        return resolvedAtTime >= cutoffTime;
    });
};
