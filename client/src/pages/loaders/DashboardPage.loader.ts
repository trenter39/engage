import api from '../../api/axios';
import { type LoaderFunctionArgs } from 'react-router-dom';

import { type WorkspaceMetrics } from '../../hooks/useWorkspaceMetrics';

export const dashboardLoader = async ({
    params,
}: LoaderFunctionArgs): Promise<{
    workspaceId: string;
    workspaceName: string;
    metrics: WorkspaceMetrics | null;
    workspaceLoaded: boolean;
}> => {
    const workspaceId = params.workspaceId ?? '';

    if (!workspaceId) {
        return {
            workspaceId: '',
            workspaceName: 'Workspace',
            metrics: null,
            workspaceLoaded: false,
        };
    }

    try {
        const [workspaceResult, metricsResult] = await Promise.all([
            api.get(`/workspaces/${workspaceId}`),
            api.get(`/workspaces/${workspaceId}/metrics`),
        ]);

        return {
            workspaceId,
            workspaceName: workspaceResult.data?.workspace?.name ?? 'Workspace',
            metrics: metricsResult.data ?? null,
            workspaceLoaded: true,
        };
    } catch (err) {
        console.error('Failed to load dashboard metrics:', err);
        return {
            workspaceId,
            workspaceName: 'Workspace',
            metrics: null,
            workspaceLoaded: false,
        };
    }
};
