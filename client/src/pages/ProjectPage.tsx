import api from '../api/axios';
import { isAxiosError } from 'axios';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLoaderData, useNavigate } from 'react-router-dom';
import {
    Briefcase,
    ChevronRight,
    Hash,
    Loader2,
    CircleDotDashed,
    Activity,
    ChevronDown,
    Check,
} from 'lucide-react';

import { TaskBoard } from '../components/TaskBoard';
import { TaskList } from '../components/TaskList';
import { TaskDisplaySettings } from '../components/TaskDisplaySettings';
import { ProjectActivityFeed } from '../components/ProjectActivityFeed';
import { CreateTaskModal } from '../components/modals/task';

import { useProjectTasks } from '../hooks/useProjectTasks';
import { useProjectActivity } from '../hooks/useProjectActivity';
import { useWorkspaceMembers } from '../hooks/useWorkspaceMembers';

import { PROJECTS_UPDATED_EVENT } from '../constants/events';

import {
    type TaskGroupBy,
    type TaskSortBy,
    type CompletedTasksFilter,
    type ProjectViewSettings,
    type DisplaySettings,
    DEFAULT_SETTINGS,
    GROUP_BY_OPTIONS,
    SORT_BY_OPTIONS,
    COMPLETED_TASK_OPTIONS,
    filterTasksByCompletion,
} from '../types/taskDisplay';
import { type ProjectLoaderData } from './loaders/ProjectPage.loader';

type PageType = 'tasks' | 'activity';

const readStoredSettings = (projectId: string): ProjectViewSettings => {
    try {
        const raw = localStorage.getItem(`project-view-settings:${projectId}`);
        if (!raw) return DEFAULT_SETTINGS;

        const parsed = JSON.parse(raw) as Partial<ProjectViewSettings>;

        return {
            viewMode:
                parsed.viewMode === 'list' || parsed.viewMode === 'board'
                    ? parsed.viewMode
                    : DEFAULT_SETTINGS.viewMode,
            groupBy: GROUP_BY_OPTIONS.some((option) => option.value === parsed.groupBy)
                ? (parsed.groupBy as TaskGroupBy)
                : DEFAULT_SETTINGS.groupBy,
            sortBy: SORT_BY_OPTIONS.some((option) => option.value === parsed.sortBy)
                ? (parsed.sortBy as TaskSortBy)
                : DEFAULT_SETTINGS.sortBy,
            sortDirection:
                parsed.sortDirection === 'asc' || parsed.sortDirection === 'desc'
                    ? parsed.sortDirection
                    : DEFAULT_SETTINGS.sortDirection,
            completedTasks: COMPLETED_TASK_OPTIONS.some(
                (option) => option.value === parsed.completedTasks
            )
                ? (parsed.completedTasks as CompletedTasksFilter)
                : DEFAULT_SETTINGS.completedTasks,
        };
    } catch {
        return DEFAULT_SETTINGS;
    }
};

export const ProjectPage = () => {
    const loaderData = useLoaderData() as ProjectLoaderData;
    const { workspaceId, projectId, workspaceName } = loaderData;
    const navigate = useNavigate();
    const projectIdNumber = Number(projectId);
    const workspaceIdNumber = workspaceId ? Number(workspaceId) : null;

    const [displaySettings, setDisplaySettings] = useState<ProjectViewSettings>(() =>
        readStoredSettings(projectId)
    );
    const [displayPopoverOpen, setDisplayPopoverOpen] = useState(false);
    const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false);
    const [currentPage, setCurrentPage] = useState<PageType>('tasks');
    const [selectedMemberId, setSelectedMemberId] = useState<number | null>(null);

    // Name state for navigation
    const [projectName, setProjectName] = useState(loaderData.projectName);
    const {
        tasks,
        isLoading,
        handleTaskCreated,
        handleTaskUpdated,
        handleTaskDeleted,
        createDragEndHandler,
    } = useProjectTasks(projectIdNumber);
    const { events, comments, isLoading: isActivityLoading } = useProjectActivity(projectIdNumber);
    const { members, isLoading: isMembersLoading } = useWorkspaceMembers(workspaceIdNumber);
    const hasNoTasks = tasks.length === 0;

    // Create drag end handler based on current groupBy setting
    const handleDragEnd = useMemo(
        () => createDragEndHandler(displaySettings.groupBy, members),
        [createDragEndHandler, displaySettings.groupBy, members]
    );

    useEffect(() => {
        setProjectName(loaderData.projectName);
    }, [loaderData.workspaceId, loaderData.projectId, loaderData.projectName]);

    useEffect(() => {
        const settings = readStoredSettings(projectId);
        setDisplaySettings(settings);
    }, [projectId]);

    useEffect(() => {
        localStorage.setItem(`project-view-settings:${projectId}`, JSON.stringify(displaySettings));
    }, [projectId, displaySettings]);

    const visibleTasks = useMemo(
        () => filterTasksByCompletion(tasks, displaySettings.completedTasks),
        [tasks, displaySettings.completedTasks]
    );

    const handleDisplaySettingsChange = useCallback((newSettings: DisplaySettings) => {
        const projectSettings: ProjectViewSettings = {
            viewMode: newSettings.viewMode,
            groupBy: newSettings.groupBy,
            sortBy: newSettings.sortBy,
            sortDirection: newSettings.sortDirection,
            completedTasks: newSettings.completedTasks,
        };
        setDisplaySettings(projectSettings);
    }, []);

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
            } catch (error: unknown) {
                if (isAxiosError(error)) {
                    if (error?.response?.status === 404 && workspaceId) {
                        navigate(`/workspace/${workspaceId}/dashboard`, { replace: true });
                    }
                }
            }
        };

        window.addEventListener(PROJECTS_UPDATED_EVENT, handleProjectsUpdated);
        return () => window.removeEventListener(PROJECTS_UPDATED_EVENT, handleProjectsUpdated);
    }, [workspaceId, projectId, navigate]);

    return (
        <div className="flex h-full min-h-0 flex-col bg-white">
            {/* Top Navigation Bar */}
            <div className="flex items-center gap-2.5 border-b border-gray-200 px-6 py-4 text-sm">
                <div className="flex items-center gap-2.5 flex-1">
                    <div className="flex items-center gap-1 font-semibold text-black">
                        <Briefcase size={16} />
                        <span>{workspaceName}</span>
                    </div>
                    <ChevronRight size={16} className="text-gray-400" />
                    <div className="flex items-center gap-1 font-semibold text-black">
                        <Hash size={16} className="text-black" />
                        <span>{projectName}</span>
                    </div>
                </div>
            </div>

            {/* Main Board Area */}
            <div className="flex-1 min-h-0 overflow-hidden p-6">
                <div className="flex h-full min-h-0 flex-col gap-4">
                    <div className="shrink-0 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setCurrentPage('tasks');
                                    setSelectedMemberId(null);
                                }}
                                className={`inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold transition-colors hover:cursor-pointer ${
                                    currentPage === 'tasks'
                                        ? 'bg-gray-100 text-black'
                                        : 'text-gray-600 hover:bg-gray-50 hover:text-black'
                                }`}
                            >
                                <CircleDotDashed size={15} />
                                Tasks
                            </button>
                            <button
                                type="button"
                                onClick={() => setCurrentPage('activity')}
                                className={`inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold transition-colors hover:cursor-pointer ${
                                    currentPage === 'activity'
                                        ? 'bg-gray-100 text-black'
                                        : 'text-gray-600 hover:bg-gray-50 hover:text-black'
                                }`}
                            >
                                <Activity size={15} />
                                Activity
                            </button>
                        </div>

                        <div className="flex items-center gap-3">
                            {currentPage === 'tasks' && (
                                <TaskDisplaySettings
                                    showProjectFilter={false}
                                    onChange={handleDisplaySettingsChange}
                                    initialValues={displaySettings}
                                    projectList={[]}
                                    displayPopoverOpen={displayPopoverOpen}
                                    setDisplayPopoverOpen={setDisplayPopoverOpen}
                                />
                            )}

                            {currentPage === 'activity' && (
                                <DropdownMenu.Root>
                                    <DropdownMenu.Trigger asChild>
                                        <button
                                            type="button"
                                            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-semibold text-black transition-colors hover:cursor-pointer hover:bg-gray-50"
                                        >
                                            <span>
                                                {selectedMemberId === null
                                                    ? 'All members'
                                                    : members.find((m) => m.id === selectedMemberId)
                                                          ?.name || `Member #${selectedMemberId}`}
                                            </span>
                                            <ChevronDown size={14} />
                                        </button>
                                    </DropdownMenu.Trigger>
                                    <DropdownMenu.Portal>
                                        <DropdownMenu.Content
                                            side="bottom"
                                            align="end"
                                            sideOffset={2}
                                            className="z-50 mt-2 w-60 rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
                                        >
                                            <DropdownMenu.Item
                                                onSelect={() => setSelectedMemberId(null)}
                                                className="flex items-center justify-between rounded-md px-3 py-2 text-sm text-gray-800 outline-none transition-colors hover:cursor-pointer hover:bg-gray-100"
                                            >
                                                <span>All members</span>
                                                {selectedMemberId === null ? (
                                                    <Check size={14} className="text-black" />
                                                ) : null}
                                            </DropdownMenu.Item>
                                            <DropdownMenu.Separator className="my-1 h-px bg-gray-200" />
                                            {members.map((member) => (
                                                <DropdownMenu.Item
                                                    key={member.id}
                                                    onSelect={() => setSelectedMemberId(member.id)}
                                                    className="flex items-center justify-between rounded-md px-3 py-2 text-sm text-gray-800 outline-none transition-colors hover:cursor-pointer hover:bg-gray-100"
                                                >
                                                    <span>{member.name}</span>
                                                    {selectedMemberId === member.id ? (
                                                        <Check size={14} className="text-black" />
                                                    ) : null}
                                                </DropdownMenu.Item>
                                            ))}
                                        </DropdownMenu.Content>
                                    </DropdownMenu.Portal>
                                </DropdownMenu.Root>
                            )}
                        </div>
                    </div>

                    {/* Content Area */}
                    <div className="min-h-0 flex-1 overflow-auto">
                        {currentPage === 'tasks' ? (
                            <>
                                {isLoading && tasks.length === 0 ? (
                                    <div className="flex h-full items-center justify-center">
                                        <Loader2 className="animate-spin text-gray-400" size={32} />
                                    </div>
                                ) : !hasNoTasks ? (
                                    <>
                                        {displaySettings.viewMode === 'list' ? (
                                            <TaskList
                                                tasks={visibleTasks}
                                                projectId={projectIdNumber}
                                                workspaceId={workspaceIdNumber}
                                                assignees={members}
                                                isAssigneesLoading={isMembersLoading}
                                                groupBy={displaySettings.groupBy}
                                                sortBy={displaySettings.sortBy}
                                                sortDirection={displaySettings.sortDirection}
                                                onTaskCreated={handleTaskCreated}
                                                onTaskUpdated={handleTaskUpdated}
                                                onTaskDeleted={handleTaskDeleted}
                                            />
                                        ) : (
                                            <TaskBoard
                                                tasks={visibleTasks}
                                                projectId={projectIdNumber}
                                                workspaceId={workspaceIdNumber}
                                                assignees={members}
                                                isAssigneesLoading={isMembersLoading}
                                                groupBy={displaySettings.groupBy}
                                                sortBy={displaySettings.sortBy}
                                                sortDirection={displaySettings.sortDirection}
                                                onTaskCreated={handleTaskCreated}
                                                onTaskUpdated={handleTaskUpdated}
                                                onTaskDeleted={handleTaskDeleted}
                                                onDragEnd={handleDragEnd}
                                            />
                                        )}
                                    </>
                                ) : (
                                    <div className="flex h-full items-start justify-center pt-24">
                                        <div className="w-full max-w-md p-6 text-center">
                                            <h3 className="text-lg font-medium mb-2">
                                                Your project is a blank canvas
                                            </h3>
                                            <p className="text-sm">
                                                Start building your workflow by adding your first
                                                task. Organize your {displaySettings.viewMode} view
                                                to match your team's unique pace.
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() => setIsCreateTaskModalOpen(true)}
                                                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white transition-colors hover:cursor-pointer hover:bg-gray-800"
                                            >
                                                <span>+ Add new task</span>
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </>
                        ) : (
                            <>
                                {isActivityLoading ? (
                                    <div className="flex h-full items-center justify-center">
                                        <Loader2 className="animate-spin text-gray-400" size={32} />
                                    </div>
                                ) : (
                                    <ProjectActivityFeed
                                        events={events}
                                        comments={comments}
                                        workspaceId={workspaceIdNumber || 0}
                                        projectId={projectIdNumber}
                                        selectedMemberId={selectedMemberId}
                                        members={members}
                                        hasNoTasks={hasNoTasks}
                                        onCreateTaskClick={() => setIsCreateTaskModalOpen(true)}
                                    />
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>

            <CreateTaskModal
                isOpen={isCreateTaskModalOpen}
                onClose={() => setIsCreateTaskModalOpen(false)}
                projectId={projectIdNumber}
                workspaceId={workspaceIdNumber}
                initialStatus="todo"
                initialPriority="none"
                onCreated={handleTaskCreated}
            />
        </div>
    );
};
