import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ChevronDown, ChevronRight, PanelRightClose, Plus } from 'lucide-react';

import { SidebarHeader } from './sidebar/SidebarHeader';
import { WorkspaceDropdown } from './sidebar/WorkspaceDropdown';
import { WorkspaceMenu } from './sidebar/WorkspaceMenu';
import { ProjectsList } from './sidebar/ProjectsList';
import { SidebarBottomNav } from './sidebar/SidebarBottomNav';

import { CreateWorkspaceModal, InvitePeopleModal } from './modals/workspace';
import { CreateProjectModal, DeleteProjectModal, RenameProjectModal } from './modals/project';

import { useSidebarWorkspaces } from '../hooks/useSidebarWorkspaces';
import { useSidebarProjects } from '../hooks/useSidebarProjects';

import { PROJECTS_UPDATED_EVENT, WORKSPACES_UPDATED_EVENT } from '../constants/events';

import type { Project, Workspace } from '../types/domain';

export const Sidebar = () => {
    const { workspaceId, projectId } = useParams<{ workspaceId: string; projectId: string }>();
    const navigate = useNavigate();
    const location = useLocation();

    // Initialize workspace hook with route param
    const {
        workspaces,
        activeWorkspaceId,
        activeWorkspace,
        isActiveWorkspaceAdminOrOwner,
        setActiveWorkspaceId,
        fetchWorkspaces,
        addWorkspace,
    } = useSidebarWorkspaces(workspaceId ? Number(workspaceId) : undefined);

    // Initialize projects hook
    const {
        projects,
        isLoadingProjects,
        fetchProjects,
        handleDeleteProject: deleteProjectHandler,
    } = useSidebarProjects();

    // UI States
    const [isWorkspaceSectionOpen, setIsWorkspaceSectionOpen] = useState(true);
    const [isProjectsSectionOpen, setIsProjectsSectionOpen] = useState(true);
    const [isWorkspaceDropdownOpen, setIsWorkspaceDropdownOpen] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);

    // Project state management
    const activeProjectId = projectId ? Number(projectId) : null;

    // Modal states
    const [isWorkspaceModalOpen, setIsWorkspaceModalOpen] = useState(false);
    const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
    const [isEditProjectModalOpen, setIsEditProjectModalOpen] = useState(false);
    const [isDeleteProjectModalOpen, setIsDeleteProjectModalOpen] = useState(false);
    const [editingProject, setEditingProject] = useState<Project | null>(null);
    const [deletingProject, setDeletingProject] = useState<Project | null>(null);

    // Refresh workspaces on global event
    useEffect(() => {
        const handleWorkspacesUpdated = () => {
            fetchWorkspaces();
        };

        window.addEventListener(WORKSPACES_UPDATED_EVENT, handleWorkspacesUpdated);
        return () => window.removeEventListener(WORKSPACES_UPDATED_EVENT, handleWorkspacesUpdated);
    }, [fetchWorkspaces]);

    // Refresh projects on global event
    useEffect(() => {
        const handleProjectsUpdated = (event: Event) => {
            if (!activeWorkspaceId) return;

            const customEvent = event as CustomEvent<{ workspaceId?: number }>;
            const updatedWorkspaceId = customEvent.detail?.workspaceId;

            if (!updatedWorkspaceId || updatedWorkspaceId === activeWorkspaceId) {
                fetchProjects(activeWorkspaceId);
            }
        };

        window.addEventListener(PROJECTS_UPDATED_EVENT, handleProjectsUpdated);
        return () => window.removeEventListener(PROJECTS_UPDATED_EVENT, handleProjectsUpdated);
    }, [activeWorkspaceId, fetchProjects]);

    // Load projects when workspace changes
    useEffect(() => {
        if (activeWorkspaceId) {
            fetchProjects(activeWorkspaceId);
        }
    }, [activeWorkspaceId, fetchProjects]);

    useEffect(() => {
        if (workspaceId) {
            setActiveWorkspaceId(Number(workspaceId));
        }
    }, [workspaceId, setActiveWorkspaceId]);

    const handleSelectWorkspace = (id: number) => {
        setActiveWorkspaceId(id);

        setIsEditProjectModalOpen(false);
        setEditingProject(null);

        setIsWorkspaceSectionOpen(true);
        setIsProjectsSectionOpen(true);
        setIsWorkspaceDropdownOpen(false);
        navigate(`/workspace/${id}/dashboard`);
    };

    const handleWorkspaceCreated = (workspace: Workspace) => {
        addWorkspace({ id: workspace.id, name: workspace.name });
        handleSelectWorkspace(workspace.id);
    };

    const handleOpenEditProjectModal = (project: Project) => {
        setEditingProject(project);
        setIsEditProjectModalOpen(true);
    };

    const handleCloseEditProjectModal = () => {
        setIsEditProjectModalOpen(false);
        setEditingProject(null);
    };

    const handleOpenDeleteProjectModal = (project: Project) => {
        setDeletingProject(project);
        setIsDeleteProjectModalOpen(true);
    };

    const handleCloseDeleteProjectModal = () => {
        setIsDeleteProjectModalOpen(false);
        setDeletingProject(null);
    };

    const handleDeleteProjectConfirm = async () => {
        if (!deletingProject) return;

        await deleteProjectHandler(deletingProject);

        if (activeProjectId === deletingProject.id && activeWorkspaceId) {
            navigate(`/workspace/${activeWorkspaceId}/dashboard`);
        }

        handleCloseDeleteProjectModal();
    };

    const handleProjectUpdated = (updatedProject: Project) => {
        handleCloseEditProjectModal();

        window.dispatchEvent(
            new CustomEvent(PROJECTS_UPDATED_EVENT, {
                detail: { workspaceId: updatedProject.workspaceId },
            })
        );

        if (activeProjectId === updatedProject.id && activeWorkspaceId) {
            navigate(`/workspace/${activeWorkspaceId}/project/${updatedProject.id}`);
        }
    };

    const handleProjectCreated = (project: Project) => {
        setIsProjectModalOpen(false);

        window.dispatchEvent(
            new CustomEvent(PROJECTS_UPDATED_EVENT, {
                detail: { workspaceId: project.workspaceId },
            })
        );

        if (project.workspaceId === activeWorkspaceId) {
            navigate(`/workspace/${project.workspaceId}/project/${project.id}`);
        }
    };

    const handleProjectSelect = (projectId: number) => {
        navigate(`/workspace/${activeWorkspaceId}/project/${projectId}`);
    };

    return (
        <>
            {isCollapsed && (
                <button
                    type="button"
                    className="fixed left-0 top-1/2 z-50 -translate-y-1/2 rounded-r-lg border border-l-0 border-gray-200 bg-white px-2.5 py-3 text-gray-500 shadow-lg hover:text-black lg:hidden"
                    onClick={() => setIsCollapsed(false)}
                    aria-label="Open sidebar"
                >
                    <PanelRightClose size={14} />
                </button>
            )}

            <aside
                className={`${
                    isCollapsed
                        ? 'lg:w-15 max-lg:hidden'
                        : 'fixed inset-y-0 left-0 z-50 w-60 max-w-[85vw] shadow-xl lg:static lg:z-auto lg:w-60 lg:max-w-none lg:shadow-none'
                } flex h-screen flex-col border-r border-gray-200 bg-white font-sans transition-[width,transform] duration-300`}
            >
                <SidebarHeader
                    isCollapsed={isCollapsed}
                    onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
                />

                {!isCollapsed && (
                    <>
                        <WorkspaceDropdown
                            workspaces={workspaces}
                            activeWorkspace={activeWorkspace}
                            isOpen={isWorkspaceDropdownOpen}
                            onOpenChange={setIsWorkspaceDropdownOpen}
                            onSelectWorkspace={handleSelectWorkspace}
                            onAddWorkspace={() => {
                                setIsWorkspaceDropdownOpen(false);
                                setIsWorkspaceModalOpen(true);
                            }}
                        />

                        <nav className="flex-1 overflow-y-auto overflow-x-hidden space-y-6">
                            {activeWorkspaceId && (
                                <>
                                    {/* Workspace Menu Section Header */}
                                    <div className="my-1 mx-0.5">
                                        <button
                                            onClick={() =>
                                                setIsWorkspaceSectionOpen((prev) => !prev)
                                            }
                                            className="w-full flex items-center gap-1 m-auto px-4 py-1 mb-1 rounded-lg text-[#5B5B5B] hover:text-black hover:cursor-pointer transition"
                                        >
                                            <span className="text-sm font-medium">Workspace</span>
                                            {isWorkspaceSectionOpen ? (
                                                <ChevronDown size={14} />
                                            ) : (
                                                <ChevronRight size={14} />
                                            )}
                                        </button>

                                        <div
                                            className={`transition-all duration-300 ease-in-out ${
                                                isWorkspaceSectionOpen
                                                    ? 'max-h-96 opacity-100 overflow-visible'
                                                    : 'max-h-0 opacity-0 overflow-hidden'
                                            }`}
                                        >
                                            <WorkspaceMenu
                                                activeWorkspaceId={activeWorkspaceId}
                                                isOpen={true}
                                                currentPathname={location.pathname}
                                                onDashboardClick={() =>
                                                    navigate(
                                                        `/workspace/${activeWorkspaceId}/dashboard`
                                                    )
                                                }
                                                onMembersClick={() =>
                                                    navigate(
                                                        `/workspace/${activeWorkspaceId}/members`
                                                    )
                                                }
                                                onSettingsClick={() =>
                                                    navigate(
                                                        `/workspace/${activeWorkspaceId}/settings`
                                                    )
                                                }
                                                onInviteClick={() => setIsInviteModalOpen(true)}
                                            />
                                        </div>
                                    </div>

                                    {/* Projects Section */}
                                    <div className="my-1 mx-0.5">
                                        <div className="w-full flex items-center justify-between px-4 py-1 mb-1 rounded-lg hover:cursor-pointer">
                                            <button
                                                onClick={() =>
                                                    setIsProjectsSectionOpen((prev) => !prev)
                                                }
                                                className="flex items-center gap-1 text-[#5B5B5B] hover:text-black hover:cursor-pointer transition flex-1"
                                            >
                                                <span className="text-sm font-medium">
                                                    Projects
                                                </span>
                                                {isProjectsSectionOpen ? (
                                                    <ChevronDown size={14} />
                                                ) : (
                                                    <ChevronRight size={14} />
                                                )}
                                            </button>
                                            {isActiveWorkspaceAdminOrOwner && (
                                                <div
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setIsProjectModalOpen(true);
                                                    }}
                                                    className="text-gray-500 hover:text-black transition p-1 hover:cursor-pointer cursor-pointer"
                                                >
                                                    <Plus size={14} />
                                                </div>
                                            )}
                                        </div>

                                        <div
                                            className={`transition-all duration-150 ease-in-out ${
                                                isProjectsSectionOpen
                                                    ? 'max-h-96 opacity-100 overflow-visible'
                                                    : 'max-h-0 opacity-0 overflow-hidden'
                                            }`}
                                        >
                                            <ProjectsList
                                                projects={projects}
                                                activeProjectId={activeProjectId}
                                                isLoading={isLoadingProjects}
                                                onProjectSelect={handleProjectSelect}
                                                onEditProject={handleOpenEditProjectModal}
                                                onDeleteProject={handleOpenDeleteProjectModal}
                                                canManageProjects={isActiveWorkspaceAdminOrOwner}
                                            />
                                        </div>
                                    </div>
                                </>
                            )}
                        </nav>

                        <SidebarBottomNav
                            currentPathname={location.pathname}
                            onAccountClick={() => navigate('/account')}
                            activeWorkspaceId={activeWorkspaceId}
                            onMyTasksClick={() =>
                                navigate(`/workspace/${activeWorkspaceId}/my-tasks`)
                            }
                        />
                    </>
                )}

                {/* Modals */}
                <CreateWorkspaceModal
                    isOpen={isWorkspaceModalOpen}
                    onClose={() => setIsWorkspaceModalOpen(false)}
                    onCreated={handleWorkspaceCreated}
                />

                <CreateProjectModal
                    isOpen={isProjectModalOpen}
                    onClose={() => setIsProjectModalOpen(false)}
                    workspaceId={activeWorkspaceId}
                    onCreated={handleProjectCreated}
                />

                <RenameProjectModal
                    isOpen={isEditProjectModalOpen}
                    onClose={handleCloseEditProjectModal}
                    project={editingProject}
                    onUpdated={handleProjectUpdated}
                />

                <DeleteProjectModal
                    isOpen={isDeleteProjectModalOpen}
                    projectName={deletingProject?.name ?? ''}
                    onClose={handleCloseDeleteProjectModal}
                    onDelete={handleDeleteProjectConfirm}
                />

                <InvitePeopleModal
                    isOpen={isInviteModalOpen}
                    onClose={() => setIsInviteModalOpen(false)}
                    workspaceId={activeWorkspaceId}
                    workspaceName={activeWorkspace?.name}
                />
            </aside>
        </>
    );
};
