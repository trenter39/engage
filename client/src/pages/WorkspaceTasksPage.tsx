import { useCallback, useEffect, useMemo, useState } from 'react';
import { type LoaderFunctionArgs, useLoaderData, useNavigate, useParams } from 'react-router-dom';
import { BadgeAlert, Briefcase, ChevronRight, CircleDotDashed, Loader2, CircleDot } from 'lucide-react';
import type { DropResult } from '@hello-pangea/dnd';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { TASKS_UPDATED_EVENT } from '../constants/events';
import { TaskBoard } from '../components/TaskBoard';
import { TaskList } from '../components/TaskList';
import { TaskDisplaySettings } from '../components/TaskDisplaySettings';
import { useWorkspaceMembers } from '../hooks/useWorkspaceMembers';
import useWorkspaceStatusTasks, { type WorkspaceTaskStatus } from '../hooks/useWorkspaceStatusTasks';
import type { Project, Task, TaskPriority, TaskStatus } from '../types/domain';
import { type DisplaySettings, DEFAULT_SETTINGS, filterTasksByCompletion } from '../types/taskDisplay';

type WorkspaceTasksLoaderData = {
    workspaceId: string;
    workspaceName: string;
    projects: Project[];
};

export const workspaceTasksLoader = async ({ params }: LoaderFunctionArgs): Promise<WorkspaceTasksLoaderData> => {
    const workspaceId = params.workspaceId ?? '';

    if (!workspaceId) {
        return {
            workspaceId,
            workspaceName: 'Workspace',
            projects: [],
        };
    }

    try {
        const [workspaceRes, projectsRes] = await Promise.all([
            api.get(`/workspaces/${workspaceId}`),
            api.get(`/workspaces/${workspaceId}/projects`),
        ]);

        return {
            workspaceId,
            workspaceName: workspaceRes.data?.workspace?.name ?? 'Workspace',
            projects: projectsRes.data ?? [],
        };
    } catch {
        return {
            workspaceId,
            workspaceName: 'Workspace',
            projects: [],
        };
    }
};

const readStoredSettings = (workspaceId: string): DisplaySettings => {
    try {
        const raw = localStorage.getItem(`workspace-task-status-view-settings:${workspaceId}`);
        if (!raw) {
            return {
                ...DEFAULT_SETTINGS,
                selectedProjectId: null,
            };
        }

        const parsed = JSON.parse(raw) as Partial<DisplaySettings>;

        return {
            viewMode: parsed.viewMode === 'list' || parsed.viewMode === 'board' ? parsed.viewMode : DEFAULT_SETTINGS.viewMode,
            groupBy:
                parsed.groupBy === 'status' || parsed.groupBy === 'priority' || parsed.groupBy === 'assignee'
                    ? parsed.groupBy
                    : DEFAULT_SETTINGS.groupBy,
            sortBy:
                parsed.sortBy === 'createdAt' ||
                    parsed.sortBy === 'dueDate' ||
                    parsed.sortBy === 'priority' ||
                    parsed.sortBy === 'title' ||
                    parsed.sortBy === 'assignee'
                    ? parsed.sortBy
                    : DEFAULT_SETTINGS.sortBy,
            sortDirection: parsed.sortDirection === 'asc' || parsed.sortDirection === 'desc' ? parsed.sortDirection : DEFAULT_SETTINGS.sortDirection,
            completedTasks:
                parsed.completedTasks === 'all' ||
                    parsed.completedTasks === 'past_day' ||
                    parsed.completedTasks === 'past_week' ||
                    parsed.completedTasks === 'past_month' ||
                    parsed.completedTasks === 'none'
                    ? parsed.completedTasks
                    : DEFAULT_SETTINGS.completedTasks,
            selectedProjectId: parsed.selectedProjectId ?? null,
        };
    } catch {
        return {
            ...DEFAULT_SETTINGS,
            selectedProjectId: null,
        };
    }
};

const isWorkspaceTaskStatus = (value: string | undefined): value is WorkspaceTaskStatus => value === 'open' || value === 'overdue';

export const WorkspaceTasksPage = () => {
    const loaderData = useLoaderData() as WorkspaceTasksLoaderData;
    const navigate = useNavigate();
    const { status } = useParams();
    const activeStatus: WorkspaceTaskStatus = isWorkspaceTaskStatus(status) ? status : 'open';
    const workspaceId = loaderData.workspaceId;
    const workspaceIdNumber = workspaceId ? Number(workspaceId) : null;

    const [displayPopoverOpen, setDisplayPopoverOpen] = useState(false);
    const [displaySettings, setDisplaySettings] = useState<DisplaySettings>(() => readStoredSettings(workspaceId));

    const { tasks, isLoading, handleTaskUpdated, handleTaskDeleted, refreshTasks } = useWorkspaceStatusTasks(
        workspaceIdNumber,
        activeStatus
    );
    const { members, isLoading: isMembersLoading } = useWorkspaceMembers(workspaceIdNumber);

    useEffect(() => {
        setDisplaySettings(readStoredSettings(workspaceId));
        setDisplayPopoverOpen(false);
    }, [workspaceId, activeStatus]);

    useEffect(() => {
        localStorage.setItem(`workspace-task-status-view-settings:${workspaceId}`, JSON.stringify(displaySettings));
    }, [workspaceId, displaySettings]);

    useEffect(() => {
        const handleTasksUpdated = (event: Event) => {
            if (!workspaceIdNumber) return;

            const customEvent = event as CustomEvent<{ workspaceId?: number }>;
            const updatedWorkspaceId = customEvent.detail?.workspaceId;

            if (updatedWorkspaceId && updatedWorkspaceId !== workspaceIdNumber) {
                return;
            }

            refreshTasks();
        };

        window.addEventListener(TASKS_UPDATED_EVENT, handleTasksUpdated);
        return () => window.removeEventListener(TASKS_UPDATED_EVENT, handleTasksUpdated);
    }, [refreshTasks, workspaceIdNumber]);

    const filteredByProject = useMemo(() => {
        if (!displaySettings.selectedProjectId) {
            return tasks;
        }

        return tasks.filter((task) => task.projectId === displaySettings.selectedProjectId);
    }, [tasks, displaySettings.selectedProjectId]);

    const visibleTasks = useMemo(
        () => filterTasksByCompletion(filteredByProject, displaySettings.completedTasks),
        [filteredByProject, displaySettings.completedTasks]
    );

    const handleDisplaySettingsChange = useCallback((newSettings: DisplaySettings) => {
        setDisplaySettings(newSettings);
    }, []);

    const handleBoardDragEnd = useCallback(
        async (result: DropResult) => {
            const { destination, source, draggableId } = result;

            if (!destination) return;
            if (destination.droppableId === source.droppableId && destination.index === source.index) return;

            const draggedTask = tasks.find((task) => task.id.toString() === draggableId);
            if (!draggedTask) return;

            const groupBy = displaySettings.groupBy;
            let payload: { status?: TaskStatus; priority?: TaskPriority; assigneeId?: number | null } | null = null;
            let optimisticUpdate: Partial<Task> = {};

            if (groupBy === 'status') {
                payload = { status: destination.droppableId as TaskStatus };
                optimisticUpdate = { status: destination.droppableId as TaskStatus };
            } else if (groupBy === 'priority') {
                const priorityValue = destination.droppableId.split(':')[1] as TaskPriority;
                payload = { priority: priorityValue };
                optimisticUpdate = { priority: priorityValue };
            } else if (groupBy === 'assignee') {
                const newAssigneeId = destination.droppableId === 'assignee:unassigned'
                    ? null
                    : Number(destination.droppableId.split(':')[1]);
                payload = { assigneeId: newAssigneeId };
                optimisticUpdate = { assigneeId: newAssigneeId };

                if (newAssigneeId && members) {
                    const assignee = members.find((member) => member.id === newAssigneeId);
                    if (assignee) {
                        optimisticUpdate.assigneeName = assignee.name;
                    }
                } else {
                    optimisticUpdate.assigneeName = null;
                }
            }

            if (!payload) return;

            handleTaskUpdated({
                ...draggedTask,
                ...optimisticUpdate,
            } as Task);

            try {
                await api.patch(`/tasks/${draggedTask.id}`, payload);
                window.dispatchEvent(
                    new CustomEvent(TASKS_UPDATED_EVENT, {
                        detail: { workspaceId: workspaceIdNumber, projectId: draggedTask.projectId },
                    })
                );
            } catch {
                toast.error("Couldn't save changes");
                refreshTasks();
            }
        },
        [displaySettings.groupBy, handleTaskUpdated, members, refreshTasks, tasks, workspaceIdNumber]
    );

    const goToStatus = (nextStatus: WorkspaceTaskStatus) => {
        if (!workspaceId) return;
        navigate(`/workspace/${workspaceId}/tasks/${nextStatus}`);
    };

    return (
        <div className="flex h-full min-h-0 flex-col bg-white">
            <div className="flex items-center gap-2.5 border-b border-gray-200 px-6 py-4 text-sm">
                <div className="flex flex-1 items-center gap-2.5">
                    <div className="flex items-center gap-1 font-semibold text-black">
                        <Briefcase size={16} />
                        <span>{loaderData.workspaceName}</span>
                    </div>
                    <ChevronRight size={16} className="text-gray-400" />
                    <div className="flex items-center gap-1 font-semibold text-black">
                        <CircleDotDashed size={16} className="text-black" />
                        <span>Tasks</span>
                    </div>
                </div>
            </div>

            <div className="flex-1 min-h-0 overflow-hidden p-6">
                <div className="flex h-full min-h-0 flex-col gap-4">
                    <div className="shrink-0 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => goToStatus('open')}
                                className={`inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold transition-colors hover:cursor-pointer ${activeStatus === 'open'
                                    ? 'bg-gray-100 text-black'
                                    : 'text-gray-600 hover:bg-gray-50 hover:text-black'
                                    }`}
                            >
                                <CircleDot size={15} />
                                Open
                            </button>
                            <button
                                type="button"
                                onClick={() => goToStatus('overdue')}
                                className={`inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold transition-colors hover:cursor-pointer ${activeStatus === 'overdue'
                                    ? 'bg-gray-100 text-black'
                                    : 'text-gray-600 hover:bg-gray-50 hover:text-black'
                                    }`}
                            >
                                <BadgeAlert size={15} />
                                Overdue
                            </button>
                        </div>

                        <div className="flex items-center gap-3">
                            <TaskDisplaySettings
                                workspaceId={workspaceIdNumber || 0}
                                showProjectFilter={true}
                                onChange={handleDisplaySettingsChange}
                                initialValues={displaySettings}
                                projectList={loaderData.projects}
                                displayPopoverOpen={displayPopoverOpen}
                                setDisplayPopoverOpen={setDisplayPopoverOpen}
                            />
                        </div>
                    </div>

                    <div className="min-h-0 flex-1 overflow-auto">
                        {isLoading ? (
                            <div className="flex h-64 items-center justify-center">
                                <Loader2 className="animate-spin text-gray-400" size={32} />
                            </div>
                        ) : visibleTasks.length === 0 ? (
                            <div className="flex h-full items-start justify-center pt-24">
                                <div className="w-full max-w-md p-6 text-center">
                                    <h3 className="mb-2 text-lg font-medium">
                                        {activeStatus === 'open' ? 'No open tasks found' : 'No overdue tasks found'}
                                    </h3>
                                    <p className="text-sm text-gray-500">Try changing the project filter or display settings.</p>
                                </div>
                            </div>
                        ) : displaySettings.viewMode === 'list' ? (
                            <TaskList
                                tasks={visibleTasks}
                                workspaceId={workspaceIdNumber}
                                projectId={undefined}
                                assignees={members}
                                isAssigneesLoading={isMembersLoading}
                                groupBy={displaySettings.groupBy}
                                sortBy={displaySettings.sortBy}
                                sortDirection={displaySettings.sortDirection}
                                onTaskCreated={() => undefined}
                                onTaskUpdated={handleTaskUpdated}
                                onTaskDeleted={handleTaskDeleted}
                                allowCreateTask={false}
                            />
                        ) : (
                            <TaskBoard
                                tasks={visibleTasks}
                                workspaceId={workspaceIdNumber}
                                projectId={undefined}
                                assignees={members}
                                isAssigneesLoading={isMembersLoading}
                                groupBy={displaySettings.groupBy}
                                sortBy={displaySettings.sortBy}
                                sortDirection={displaySettings.sortDirection}
                                onTaskCreated={() => undefined}
                                onTaskUpdated={handleTaskUpdated}
                                onTaskDeleted={handleTaskDeleted}
                                onDragEnd={handleBoardDragEnd}
                                allowCreateTask={false}
                            />
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default WorkspaceTasksPage;