import api from '../api/axios';
import toast from 'react-hot-toast';
import { useEffect, useMemo, useState } from 'react';
import { Briefcase, ChevronRight, Hash, LineChart, Plus } from 'lucide-react';
import { type LoaderFunctionArgs, useLoaderData, useNavigate } from 'react-router-dom';
import { CreateProjectModal } from '../components/modals/project';
import { PROJECTS_UPDATED_EVENT } from '../constants/events';

type ProjectStats = {
    id: number;
    name: string;
    workspaceId: number;
    createdAt: string;
    todoCount: string;
    inProgressCount: string;
    doneCount: string;
};

type DashboardLoaderData = {
    workspaceId: string;
    workspaceName: string;
    projects: ProjectStats[];
};

export const dashboardLoader = async ({ params }: LoaderFunctionArgs): Promise<DashboardLoaderData> => {
    const workspaceId = params.workspaceId ?? '';

    if (!workspaceId) {
        return {
            workspaceId: '',
            workspaceName: 'Workspace',
            projects: [],
        };
    }

    try {
        const [workspaceResponse, projectsResponse] = await Promise.all([
            api.get(`/workspaces/${workspaceId}`),
            api.get(`/workspaces/${workspaceId}/projects?include=stats`),
        ]);

        return {
            workspaceId,
            workspaceName: workspaceResponse.data?.workspace?.name ?? 'Workspace',
            projects: projectsResponse.data ?? [],
        };
    } catch {
        return {
            workspaceId,
            workspaceName: 'Workspace',
            projects: [],
        };
    }
};

export const DashboardPage = () => {
    const loaderData = useLoaderData() as DashboardLoaderData;
    const workspaceId = loaderData.workspaceId;
    const navigate = useNavigate();

    const [projects, setProjects] = useState<ProjectStats[]>(loaderData.projects);
    const workspaceName = loaderData.workspaceName;

    const [isCreateProjectModalOpen, setIsCreateProjectModalOpen] = useState(false);

    useEffect(() => {
        setProjects(loaderData.projects);
    }, [loaderData.workspaceId, loaderData.projects]);

    useEffect(() => {
        const handleProjectsUpdated = async (event: Event) => {
            if (!workspaceId) return;

            const customEvent = event as CustomEvent<{ workspaceId?: number }>;
            const updatedWorkspaceId = customEvent.detail?.workspaceId;

            if (updatedWorkspaceId && updatedWorkspaceId !== Number(workspaceId)) {
                return;
            }

            try {
                const response = await api.get(`/workspaces/${workspaceId}/projects?include=stats`);
                setProjects(response.data);
            } catch (error) {
                toast.error('Unable to refresh projects');
            }
        };

        window.addEventListener(PROJECTS_UPDATED_EVENT, handleProjectsUpdated);
        return () => window.removeEventListener(PROJECTS_UPDATED_EVENT, handleProjectsUpdated);
    }, [workspaceId]);

    const normalizedProjects = useMemo(
        () =>
            projects.map((project) => ({
                ...project,
                todoCount: Number(project.todoCount),
                inProgressCount: Number(project.inProgressCount),
                doneCount: Number(project.doneCount),
            })),
        [projects]
    );

    const handleProjectCreated = (createdProject: {
        id: number;
        name: string;
        workspaceId: number;
        createdAt: string;
    }) => {
        if (!workspaceId) {
            return;
        }

        setProjects((prev) => [
            ...prev,
            {
                id: createdProject.id,
                name: createdProject.name,
                workspaceId: createdProject.workspaceId,
                createdAt: createdProject.createdAt,
                todoCount: '0',
                inProgressCount: '0',
                doneCount: '0',
            },
        ]);

        setIsCreateProjectModalOpen(false);
        window.dispatchEvent(
            new CustomEvent(PROJECTS_UPDATED_EVENT, {
                detail: { workspaceId: Number(workspaceId) },
            })
        );
        navigate(`/workspace/${workspaceId}/project/${createdProject.id}`);
    };

    return (
        <div className="flex flex-col h-full bg-white">
            <div className="flex items-center gap-2.5 px-6 py-4 border-b border-gray-200 text-sm">
                <div className="flex items-center gap-1 font-semibold text-black">
                    <Briefcase size={16} />
                    <span>{workspaceName}</span>
                </div>
                <ChevronRight size={16} className="text-gray-400" />
                <div className="flex items-center gap-1 font-semibold text-black">
                    <LineChart size={16} />
                    <span>Dashboard</span>
                </div>
            </div>

            <div className="p-6 max-w-4xl">
                <div className="grid grid-cols-[minmax(300px,1fr)_minmax(300px,2fr)] gap-3 mb-3">
                    <div className="h-10 px-3 border border-gray-200 rounded-lg text-sm font-medium flex items-center justify-between">
                        <span className="font-semibold">Projects</span>
                        <button
                            onClick={() => setIsCreateProjectModalOpen(true)}
                            className="text-gray-500 hover:text-black hover:cursor-pointer transition-colors">
                            <Plus size={15} />
                        </button>
                    </div>
                    <div className="h-10 border border-gray-200 rounded-lg overflow-hidden grid grid-cols-3 divide-x divide-gray-200 bg-white">
                        <div className="flex items-center justify-center text-sm font-medium leading-none">Todo</div>
                        <div className="flex items-center justify-center text-sm font-medium leading-none">In progress</div>
                        <div className="flex items-center justify-center text-sm font-medium leading-none">Done</div>
                    </div>
                </div>

                {normalizedProjects.length === 0 ? (
                    <div className="text-sm text-gray-400 px-1 py-2">No projects yet</div>
                ) : (
                    <div className="space-y-3">
                        {normalizedProjects.map((project) => (
                            <button
                                key={project.id}
                                onClick={() => navigate(`/workspace/${project.workspaceId}/project/${project.id}`)}
                                className="w-full grid grid-cols-[minmax(300px,1fr)_minmax(300px,2fr)] gap-3 text-left group hover:cursor-pointer">
                                <div className="h-10 px-3 border border-gray-200 rounded-lg text-sm font-medium flex items-center gap-2 group-hover:bg-gray-50">
                                    <Hash size={14} className="text-black" />
                                    <span className="truncate">{project.name}</span>
                                </div>
                                <div className="h-10 border border-gray-200 rounded-lg overflow-hidden grid grid-cols-3 divide-x divide-gray-200 group-hover:bg-gray-50">
                                    <div className="flex items-center justify-center text-sm font-medium leading-none">{project.todoCount}</div>
                                    <div className="flex items-center justify-center text-sm font-medium leading-none">{project.inProgressCount}</div>
                                    <div className="flex items-center justify-center text-sm font-medium leading-none">{project.doneCount}</div>
                                </div>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <CreateProjectModal
                isOpen={isCreateProjectModalOpen}
                onClose={() => setIsCreateProjectModalOpen(false)}
                workspaceId={workspaceId ? Number(workspaceId) : null}
                onCreated={handleProjectCreated}
            />
        </div>
    );
};