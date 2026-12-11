// Shared types

import type { AvatarColor } from '../../constants/avatarColors';

export type DashboardGroupMode = 'day' | 'week' | 'month';

type PresetDateRange =
    | 'this-week'
    | 'last-week'
    | 'this-month'
    | 'last-month'
    | 'this-year'
    | 'last-year';

type CustomDateRange = {
    start: string;
    end: string;
};

export type DashboardDateRange = PresetDateRange | CustomDateRange;

// Performance overview

export interface UserMetric {
    userId: number;
    name: string;
    avatarColor: AvatarColor;
    tasksCreated: number;
    tasksCompleted: number;
    avgCycleHours: number;
    avgLeadHours: number;
    cycleTimeSampleCount: number;
    leadTimeSampleCount: number;
    commentsCount: number;
    eventsCount: number;
}

export interface ProjectMetric {
    projectId: number;
    projectName: string;
    tasksCreated: number;
    tasksCompleted: number;
    avgCycleHours: number;
    avgLeadHours: number;
    cycleTimeSampleCount: number;
    leadTimeSampleCount: number;
    commentsCount: number;
    eventsCount: number;
}

export interface WorkspaceMetrics {
    window: { start: string; end: string; groupBy: 'day' | 'week' | 'month' };
    summary: Record<string, unknown>;
    timeseries: Record<string, unknown>;
    projects: ProjectMetric[];
    users: UserMetric[];
}

// Project breakdown

type ProjectBreakdownMetric = {
    projectId: number;
    projectName: string;
    tasksCreated: number;
    tasksCompleted: number;
    openTasks: number;
    overdueTasks: number;
    avgCycleHours: number;
};

export type ProjectBreakdownProps = {
    projects: ProjectBreakdownMetric[];
    workspaceId?: number | null;
};

export type MetricKey = 'Created' | 'Completed' | 'Open' | 'Overdue';

export type MetricSection = {
    label: string;
    options: MetricKey[];
};

export type ProjectChartRow = {
    projectId: number;
    projectName: string;
    Completed: number;
    Open: number;
    Overdue: number;
    Created: number;
    avgCycleHours: number;
};

export type SummaryRow = ProjectChartRow & {
    color: string;
    dotClass: string;
    value: number;
    percentage: number;
};

// Task throughput

export type ThroughputTask = {
    createdAt: string;
    completedAt?: string | null;
    resolvedAt?: string | null;
    status?: string;
};

export type TaskThroughputProps = {
    tasks: ThroughputTask[];
    dateRange: DashboardDateRange;
    tasksCreated?: number;
    tasksCompleted?: number;
    isLoading?: boolean;
    error?: string | null;
};

export type ThroughputBucket = {
    label: string;
    Created: number;
    Completed: number;
    start: Date;
    end: Date;
};
