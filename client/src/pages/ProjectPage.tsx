import { useEffect, useState } from 'react';
import { type LoaderFunctionArgs, useLoaderData, useNavigate } from 'react-router-dom';
import { Briefcase, ChevronRight, Hash, LayoutList, LayoutGrid, ArrowUpDown, Group, Check, Circle, CircleAlert, CircleUserRound, Calendar, CalendarX, ArrowUpNarrowWide, ArrowDownWideNarrow, Loader2 } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import api from '../api/axios';
import { TaskBoard } from '../components/TaskBoard';
import { TaskList } from '../components/TaskList';
import { CreateTaskModal } from '../components/modals/task';
import { PROJECTS_UPDATED_EVENT } from '../constants/events';
import { useProjectTasks } from '../hooks/useProjectTasks';
import { type TaskGroupBy, type TaskSortBy, type TaskSortDirection } from '../utils/taskView';

type ViewMode = 'board' | 'list';

type ProjectViewSettings = {
    viewMode: ViewMode;
    groupBy: TaskGroupBy;
    sortBy: TaskSortBy;
    sortDirection: TaskSortDirection;
};

const DEFAULT_SETTINGS: ProjectViewSettings = {
    viewMode: 'board',
    groupBy: 'status',
    sortBy: 'createdAt',
    sortDirection: 'desc',
};

const GROUP_BY_OPTIONS: Array<{ value: TaskGroupBy; label: string }> = [
    { value: 'status', label: 'Status' },
    { value: 'priority', label: 'Priority' },
    { value: 'assignee', label: 'Assignee' },
];

const GROUP_BY_ICONS: Record<TaskGroupBy, typeof Circle> = {
    status: Circle,
    priority: CircleAlert as unknown as typeof Circle,
    assignee: CircleUserRound as unknown as typeof Circle,
};

const SORT_BY_OPTIONS: Array<{ value: TaskSortBy; label: string }> = [
    { value: 'createdAt', label: 'Created date' },
    { value: 'dueDate', label: 'Due date' },
    { value: 'priority', label: 'Priority' },
    { value: 'title', label: 'Title' },
    { value: 'assignee', label: 'Assignee' },
];

const SORT_BY_ICONS: Record<TaskSortBy, any> = {
    createdAt: Calendar,
    dueDate: CalendarX,
    priority: CircleAlert,
    title: Hash,
    assignee: CircleUserRound,
};

const readStoredSettings = (projectId: string): ProjectViewSettings => {
    try {
        const raw = localStorage.getItem(`project-view-settings:${projectId}`);
        if (!raw) return DEFAULT_SETTINGS;

        const parsed = JSON.parse(raw) as Partial<ProjectViewSettings>;

        return {
            viewMode: parsed.viewMode === 'list' || parsed.viewMode === 'board' ? parsed.viewMode : DEFAULT_SETTINGS.viewMode,
            groupBy: GROUP_BY_OPTIONS.some((option) => option.value === parsed.groupBy) ? parsed.groupBy as TaskGroupBy : DEFAULT_SETTINGS.groupBy,
            sortBy: SORT_BY_OPTIONS.some((option) => option.value === parsed.sortBy) ? parsed.sortBy as TaskSortBy : DEFAULT_SETTINGS.sortBy,
            sortDirection: parsed.sortDirection === 'asc' || parsed.sortDirection === 'desc' ? parsed.sortDirection : DEFAULT_SETTINGS.sortDirection,
        };
    } catch {
        return DEFAULT_SETTINGS;
    }
};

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
    const projectIdNumber = Number(projectId);
    const workspaceIdNumber = workspaceId ? Number(workspaceId) : null;
    const [viewMode, setViewMode] = useState<ViewMode>(() => readStoredSettings(projectId).viewMode);
    const [groupBy, setGroupBy] = useState<TaskGroupBy>(DEFAULT_SETTINGS.groupBy);
    const [sortBy, setSortBy] = useState<TaskSortBy>(DEFAULT_SETTINGS.sortBy);
    const [sortDirection, setSortDirection] = useState<TaskSortDirection>(DEFAULT_SETTINGS.sortDirection);
    const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false);

    // Name state for navigation
    const [projectName, setProjectName] = useState(loaderData.projectName);
    const { tasks, isLoading, handleTaskCreated, handleTaskUpdated, handleTaskDeleted, handleDragEnd } = useProjectTasks(projectIdNumber);
    const hasNoTasks = tasks.length === 0;

    useEffect(() => {
        setProjectName(loaderData.projectName);
    }, [loaderData.workspaceId, loaderData.projectId, loaderData.projectName]);

    useEffect(() => {
        const settings = readStoredSettings(projectId);
        setViewMode(settings.viewMode);
        setGroupBy(settings.groupBy);
        setSortBy(settings.sortBy);
        setSortDirection(settings.sortDirection);
    }, [projectId]);

    useEffect(() => {
        const settings: ProjectViewSettings = {
            viewMode,
            groupBy,
            sortBy,
            sortDirection,
        };

        localStorage.setItem(`project-view-settings:${projectId}`, JSON.stringify(settings));
    }, [projectId, viewMode, groupBy, sortBy, sortDirection]);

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
            <div className="flex items-center gap-2.5 border-b border-gray-200 px-6 py-4 text-sm">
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

            {/* Main Board Area */}
            <div className="flex-1 min-h-0 overflow-hidden p-6">
                <div className="flex h-full min-h-0 flex-col gap-4">
                    <div className="shrink-0 flex flex-wrap items-center justify-between gap-3">
                        <div className="inline-flex gap-2 rounded-xl bg-white">
                            <button
                                type="button"
                                onClick={() => setViewMode('list')}
                                className={`rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold transition-colors hover:cursor-pointer ${viewMode === 'list' ? 'bg-gray-100 text-black' : 'text-gray-600 hover:text-black'
                                    }`}>
                                <span className="flex items-center gap-1 font-semibold">
                                    <LayoutList size={15} />
                                    <span>List</span>
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('board')}
                                className={`rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold transition-colors hover:cursor-pointer ${viewMode === 'board' ? 'bg-gray-100 text-black' : 'text-gray-600 hover:text-black'
                                    }`}>
                                <span className="flex items-center gap-1 font-semibold">
                                    <LayoutGrid size={15} />
                                    <span>Board</span>
                                </span>
                            </button>
                        </div>

                        <div className="inline-flex gap-2">
                            <DropdownMenu.Root>
                                <DropdownMenu.Trigger asChild>
                                    <button
                                        type="button"
                                        className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-semibold text-black transition-colors hover:cursor-pointer hover:bg-gray-50">
                                        <Group size={14} />
                                        Group
                                    </button>
                                </DropdownMenu.Trigger>

                                <DropdownMenu.Portal>
                                    <DropdownMenu.Content
                                        align="end"
                                        sideOffset={6}
                                        className="z-50 min-w-48 rounded-lg border border-gray-200 bg-white p-1 shadow-lg">
                                        {GROUP_BY_OPTIONS.map((option) => {
                                            const Icon = GROUP_BY_ICONS[option.value];
                                            return (
                                                <DropdownMenu.Item
                                                    key={option.value}
                                                    onSelect={() => setGroupBy(option.value)}
                                                    className="flex w-full items-center justify-between rounded-md px-3 py-2 text-sm text-gray-700 outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                    <span className="flex items-center gap-2 text-gray-800">
                                                        <Icon size={15} className="text-gray-500" />
                                                        {option.label}
                                                    </span>
                                                    {groupBy === option.value ? <Check size={14} className="text-black" /> : null}
                                                </DropdownMenu.Item>
                                            );
                                        })}
                                    </DropdownMenu.Content>
                                </DropdownMenu.Portal>
                            </DropdownMenu.Root>

                            <DropdownMenu.Root>
                                <DropdownMenu.Trigger asChild>
                                    <button
                                        type="button"
                                        className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-semibold text-black transition-colors hover:cursor-pointer hover:bg-gray-50">
                                        <ArrowUpDown size={14} />
                                        Sort
                                    </button>
                                </DropdownMenu.Trigger>

                                <DropdownMenu.Portal>
                                    <DropdownMenu.Content
                                        align="end"
                                        sideOffset={6}
                                        className="z-50 min-w-56 rounded-lg border border-gray-200 bg-white p-1 shadow-lg">
                                        {SORT_BY_OPTIONS.map((option) => {
                                            const Icon = SORT_BY_ICONS[option.value];
                                            return (
                                                <DropdownMenu.Item
                                                    key={option.value}
                                                    onSelect={() => setSortBy(option.value)}
                                                    className="flex w-full items-center justify-between rounded-md px-3 py-2 text-sm text-gray-700 outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                                    <span className="flex items-center gap-2 text-gray-800">
                                                        <Icon size={15} className="text-gray-500" />
                                                        {option.label}
                                                    </span>
                                                    {sortBy === option.value ? <Check size={14} className="text-black" /> : null}
                                                </DropdownMenu.Item>
                                            );
                                        })}

                                        <DropdownMenu.Separator className="my-1 h-px bg-gray-200" />

                                        <DropdownMenu.Item
                                            onSelect={() => setSortDirection('asc')}
                                            className="flex w-full items-center justify-between rounded-md px-3 py-2 text-sm text-gray-700 outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                            <span className="flex items-center gap-2 text-gray-800">
                                                <ArrowUpNarrowWide size={15} className="text-gray-500" />
                                                Ascending
                                            </span>
                                            {sortDirection === 'asc' ? <Check size={14} className="text-black" /> : null}
                                        </DropdownMenu.Item>
                                        <DropdownMenu.Item
                                            onSelect={() => setSortDirection('desc')}
                                            className="flex w-full items-center justify-between rounded-md px-3 py-2 text-sm text-gray-700 outline-none transition-colors hover:cursor-pointer focus:bg-gray-100">
                                            <span className="flex items-center gap-2 text-gray-800">
                                                <ArrowDownWideNarrow size={15} className="text-gray-500" />
                                                Descending
                                            </span>
                                            {sortDirection === 'desc' ? <Check size={14} className="text-black" /> : null}
                                        </DropdownMenu.Item>
                                    </DropdownMenu.Content>
                                </DropdownMenu.Portal>
                            </DropdownMenu.Root>
                        </div>
                    </div>

                    <div className="min-h-0 flex-1 overflow-auto">
                        {isLoading && tasks.length === 0 ? (
                            <div className="flex h-full items-center justify-center">
                                <Loader2 className="animate-spin text-gray-400" size={32} />
                            </div>
                        ) : !hasNoTasks ? (
                            <>
                                {viewMode === 'list' ? (
                                    <TaskList
                                        tasks={tasks}
                                        projectId={projectIdNumber}
                                        workspaceId={workspaceIdNumber}
                                        groupBy={groupBy}
                                        sortBy={sortBy}
                                        sortDirection={sortDirection}
                                        onTaskCreated={handleTaskCreated}
                                        onTaskUpdated={handleTaskUpdated}
                                        onTaskDeleted={handleTaskDeleted}
                                    />
                                ) : (
                                    <TaskBoard
                                        tasks={tasks}
                                        projectId={projectIdNumber}
                                        workspaceId={workspaceIdNumber}
                                        groupBy={groupBy}
                                        sortBy={sortBy}
                                        sortDirection={sortDirection}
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
                                    <h3 className='text-lg font-medium mb-2'>Your project is a blank canvas</h3>
                                    <p className="text-sm">
                                        Start building your workflow by adding your first task. Organize your {viewMode} view to match your team's unique pace.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setIsCreateTaskModalOpen(true)}
                                        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white transition-colors hover:cursor-pointer hover:bg-gray-800">
                                        <span>+ Add new task</span>
                                    </button>
                                </div>
                            </div>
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