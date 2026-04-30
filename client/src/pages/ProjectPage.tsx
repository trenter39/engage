import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Briefcase, ChevronRight, Hash } from 'lucide-react';
import api from '../api/axios';
import { KanbanBoard } from '../components/KanbanBoard';
import { PROJECTS_UPDATED_EVENT } from '../constants/events';

export const ProjectPage = () => {
    const { workspaceId, projectId } = useParams<{ workspaceId: string, projectId: string }>();

    // Name state for navigation
    const [workspaceName, setWorkspaceName] = useState('Workspace');
    const [projectName, setProjectName] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Get data for Breadcrumbs
        const fetchHeaderDetails = async () => {
            setIsLoading(true);
            try {
                const [wsRes, projRes] = await Promise.all([
                    api.get(`/workspaces/${workspaceId}`),
                    api.get(`/projects/${projectId}`)
                ]);
                setWorkspaceName(wsRes.data.workspace.name);
                setProjectName(projRes.data.project.name);
            } catch (error) {
                console.error('Error fetching details', error);
            } finally {
                setIsLoading(false);
            }
        };

        if (workspaceId && projectId) {
            fetchHeaderDetails();
        }
    }, [workspaceId, projectId]);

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
            } catch (error) {
                console.error('Error refreshing project details', error);
            }
        };

        window.addEventListener(PROJECTS_UPDATED_EVENT, handleProjectsUpdated);
        return () => window.removeEventListener(PROJECTS_UPDATED_EVENT, handleProjectsUpdated);
    }, [workspaceId, projectId]);

    if (isLoading) return <div className="flex justify-center mt-20 text-gray-400">Loading...</div>;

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