import api from '../api/axios';
import { useEffect, useState, useMemo } from 'react';

import { type Task } from '../types/domain';

type UseWorkspaceThroughputTasksResult = {
    tasks: Task[];
    isLoading: boolean;
    error: string | null;
};

export const useWorkspaceThroughputTasks = (
    projectIds: number[]
): UseWorkspaceThroughputTasksResult => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const projectIdsKey = useMemo(() => {
        return Array.from(new Set(projectIds.filter((projectId) => Number.isFinite(projectId))))
            .sort((a, b) => a - b)
            .join(',');
    }, [projectIds]);

    const normalizedProjectIds = useMemo(() => {
        if (!projectIdsKey) return [];
        return projectIdsKey.split(',').map(Number);
    }, [projectIdsKey]);

    useEffect(() => {
        let cancelled = false;

        if (normalizedProjectIds.length === 0) {
            setTasks([]);
            setError(null);
            setIsLoading(false);
            return () => {
                cancelled = true;
            };
        }

        const fetchTasks = async () => {
            setIsLoading(true);
            setError(null);

            const settled = await Promise.allSettled(
                normalizedProjectIds.map(async (projectId) => {
                    const response = await api.get<Task[]>(`/projects/${projectId}/tasks`);
                    return response.data ?? [];
                })
            );

            if (cancelled) {
                return;
            }

            const nextTasks: Task[] = [];
            let failureCount = 0;

            for (const entry of settled) {
                if (entry.status === 'fulfilled') {
                    nextTasks.push(...entry.value);
                } else {
                    failureCount += 1;
                }
            }

            setTasks(nextTasks);
            setError(
                nextTasks.length === 0 && failureCount > 0
                    ? 'Failed to load task throughput data'
                    : null
            );
            setIsLoading(false);
        };

        void fetchTasks();

        return () => {
            cancelled = true;
        };
    }, [normalizedProjectIds]);

    return { tasks, isLoading, error };
};

export default useWorkspaceThroughputTasks;
