import api from '../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useEffect, useState, useCallback } from 'react';

import type { AvatarColor } from '../constants/avatarColors';

export type MetricsWindow = {
    start: string;
    end: string;
    groupBy: 'day' | 'week' | 'month';
};

export type WorkspaceSummary = {
    tasksCreated: number;
    tasksCompleted: number;
    openTasks: number;
    overdueTasks: number;
    avgCycleHours: number;
    avgLeadHours: number;
    cycleTimeSampleCount: number;
    leadTimeSampleCount: number;
    commentsCount: number;
    eventsCount: number;
};

export type TimeseriesPoint = { bucket: string; value: number };

export type ProjectMetrics = {
    projectId: number;
    projectName: string;
    tasksCreated: number;
    tasksCompleted: number;
    openTasks: number;
    overdueTasks: number;
    avgCycleHours: number;
    avgLeadHours: number;
    cycleTimeSampleCount: number;
    leadTimeSampleCount: number;
    commentsCount: number;
    eventsCount: number;
};

export type UserMetrics = {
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
};

export type WorkspaceMetrics = {
    window: MetricsWindow;
    summary: WorkspaceSummary;
    timeseries: {
        created: TimeseriesPoint[];
        completed: TimeseriesPoint[];
        avgCycleHours: TimeseriesPoint[];
    };
    projects: ProjectMetrics[];
    users: UserMetrics[];
};

export const useWorkspaceMetrics = (
    workspaceId: number | null,
    opts?: { groupBy?: 'day' | 'week' | 'month'; start?: string; end?: string }
) => {
    const [data, setData] = useState<WorkspaceMetrics | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetch = useCallback(async () => {
        if (!workspaceId) return;
        setIsLoading(true);
        setError(null);
        try {
            const params: Record<string, string> = {};
            if (opts?.groupBy) params.groupBy = opts.groupBy;
            if (opts?.start) params.start = opts.start;
            if (opts?.end) params.end = opts.end;

            const res = await api.get(`/workspaces/${workspaceId}/metrics`, { params });
            setData(res.data);
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error?.response?.data?.error || 'Failed to load metrics'
                : 'Failed to load metrics';
            toast.error(message);
            setError(message);
            setData(null);
        } finally {
            setIsLoading(false);
        }
    }, [workspaceId, opts]);

    useEffect(() => {
        fetch();
    }, [fetch]);

    return { data, isLoading, error, refresh: fetch };
};

export default useWorkspaceMetrics;
