import { useEffect, useState } from 'react';
import { type LoaderFunctionArgs, useLoaderData, useNavigate } from 'react-router-dom';
import { Briefcase, ChevronRight, Hash } from 'lucide-react';
import api from '../api/axios';
import { KanbanBoard } from '../components/KanbanBoard';
import { PROJECTS_UPDATED_EVENT } from '../constants/events';

type ProjectLoaderData = {
    workspaceId: string;
    projectId: string;
    workspaceName: string;
    projectName: string;
};

export const projectLoader = async ({ params }: LoaderFunctionArgs): Promise<ProjectLoaderData> => {
    const workspaceId = params.workspaceId ?? '';
    const projectId = params.projectId ?? '';

    if (!workspaceId || !projectId) {
        return {
            workspaceId,
            projectId,
            workspaceName: 'Workspace',
            projectName: 'Project',
        };
    }

    try {
        const [wsRes, projRes] = await Promise.all([
            api.get(`/workspaces/${workspaceId}`),
            api.get(`/projects/${projectId}`),
        ]);

        return {
            workspaceId,
            projectId,
            workspaceName: wsRes.data?.workspace?.name ?? 'Workspace',
            projectName: projRes.data?.project?.name ?? 'Project',
        };
    } catch {
        return {
            workspaceId,
            projectId,
            workspaceName: 'Workspace',
            projectName: 'Project',
        };
    }
};

export const ProjectPage = () => {
    const loaderData = useLoaderData() as ProjectLoaderData;
    const { workspaceId, projectId, workspaceName } = loaderData;
    const navigate = useNavigate();

    // Name state for navigation
    const [projectName, setProjectName] = useState(loaderData.projectName);

    useEffect(() => {
        setProjectName(loaderData.projectName);
    }, [loaderData.workspaceId, loaderData.projectId, loaderData.projectName]);

    useEffect(() => {
        const handleProjectsUpdated = async (event: Event) => {
            if (!workspaceId || !projectId) return;

            const customEvent = event as CustomEvent<{ workspaceId?: number }>;
            const updatedWorkspaceId = customEvent.detail?.workspaceId;

            if (updatedWorkspaceId && updatedWorkspaceId !== Number(workspaceId)) {
                return;
            }

            try {
                const response = await api.get(`/projects/${projectId}`);
                setProjectName(response.data.project.name);
            } catch (error: any) {
                if (error?.response?.status === 404 && workspaceId) {
                    navigate(`/workspace/${workspaceId}/dashboard`, { replace: true });
                    return;
                }
            }
        };

        window.addEventListener(PROJECTS_UPDATED_EVENT, handleProjectsUpdated);
        return () => window.removeEventListener(PROJECTS_UPDATED_EVENT, handleProjectsUpdated);
    }, [workspaceId, projectId, navigate]);

    return (
        <div className="flex h-full min-h-0 flex-col bg-white">
            {/* Top Navigation Bar */}
            <div className="flex items-center gap-2.5 px-6 py-4 border-b border-gray-200 text-sm">
                <div className="flex items-center gap-1 font-semibold text-black">
                    <Briefcase size={16} />
                    <span>{workspaceName}</span>
                </div>
                <ChevronRight size={16} className='text-gray-400' />
                <div className="flex items-center gap-1 font-semibold text-black">
                    <Hash size={16} className="text-black" />
                    <span>{projectName}</span>
                </div>
            </div>

            {/* Main Board Area */}
            <div className="flex-1 min-h-0 overflow-auto p-6">
                <KanbanBoard projectId={Number(projectId)} workspaceId={workspaceId ? Number(workspaceId) : null} />
            </div>
        </div>
    );
};