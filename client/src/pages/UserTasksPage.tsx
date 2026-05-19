import { useCallback, useEffect, useMemo, useState } from 'react';
import { type LoaderFunctionArgs, useLoaderData, useNavigate, useParams } from 'react-router-dom';
import { Briefcase, Check, ChevronDown, ChevronRight, CircleUserRound, Loader2 } from 'lucide-react';
import { type DropResult } from '@hello-pangea/dnd';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { TASKS_UPDATED_EVENT } from '../constants/events';
import { TaskList } from '../components/TaskList';
import { TaskBoard } from '../components/TaskBoard';
import { TaskDisplaySettings } from '../components/TaskDisplaySettings';
import { useUserTasks, type TaskType } from '../hooks/useUserTasks';
import type { Project, Task, TaskPriority, TaskStatus, WorkspaceMember } from '../types/domain';
import {
    type DisplaySettings,
    DEFAULT_SETTINGS,
    filterTasksByCompletion,
} from '../types/taskDisplay';

type UserTasksLoaderData = {
    workspaceId: string;
    workspaceName: string;
    projects: Project[];
    members: WorkspaceMember[];
};

export const userTasksLoader = async ({ params }: LoaderFunctionArgs): Promise<UserTasksLoaderData> => {
    const workspaceId = params.workspaceId ?? '';

    if (!workspaceId) {
        return {
            workspaceId,
            workspaceName: 'Workspace',
            projects: [],
            members: [],
        };
    }

    try {
        const [wsRes, projRes, membersRes] = await Promise.all([
            api.get(`/workspaces/${workspaceId}`),
            api.get(`/workspaces/${workspaceId}/projects`),
            api.get(`/workspaces/${workspaceId}/members`),
        ]);

        return {
            workspaceId,
            workspaceName: wsRes.data?.workspace?.name ?? 'Workspace',
            projects: projRes.data ?? [],
            members: membersRes.data?.users ?? [],
        };
    } catch {
        return {
            workspaceId,
            workspaceName: 'Workspace',
            projects: [],
            members: [],
        };
    }
};

const readStoredSettings = (workspaceId: string, userId: string): DisplaySettings => {
    try {
        const raw = localStorage.getItem(`user-tasks-view-settings:${workspaceId}:${userId}`);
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

export const UserTasksPage = () => {
    const loaderData = useLoaderData() as UserTasksLoaderData;
    const navigate = useNavigate();
    const params = useParams();
    const workspaceId = loaderData.workspaceId;
    const workspaceIdNumber = Number(workspaceId);
    const userId = params.userId ?? '';
    const selectedUserId = Number(userId);

    const [currentTab, setCurrentTab] = useState<TaskType>('assigned');
    const [displayPopoverOpen, setDisplayPopoverOpen] = useState(false);
    const [displaySettings, setDisplaySettings] = useState<DisplaySettings>(() =>
        readStoredSettings(workspaceId, userId)
    );

    const { tasks, isLoading, handleTaskUpdated, handleTaskDeleted, refetchTasks } = useUserTasks(
        workspaceIdNumber,
        currentTab,
        selectedUserId
    );

    const selectedMember = useMemo(
        () => loaderData.members.find((member) => member.id === selectedUserId) ?? null,
        [loaderData.members, selectedUserId]
    );

    const selectedMemberLabel = selectedMember?.name ?? (userId ? `Member #${userId}` : 'Member');

    useEffect(() => {
        setDisplaySettings(readStoredSettings(workspaceId, userId));
        setDisplayPopoverOpen(false);
    }, [workspaceId, userId]);

    useEffect(() => {
        localStorage.setItem(`user-tasks-view-settings:${workspaceId}:${userId}`, JSON.stringify(displaySettings));
    }, [workspaceId, userId, displaySettings]);

    const filteredByProject = useMemo(() => {
        if (!displaySettings.selectedProjectId) {
            return tasks;
        }

        return tasks.filter((task) => task.projectId === displaySettings.selectedProjectId);
    }, [tasks, displaySettings.selectedProjectId]);

    const visibleTasks = useMemo(() => filterTasksByCompletion(filteredByProject, displaySettings.completedTasks), [
        filteredByProject,
        displaySettings.completedTasks,
    ]);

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
                
                // Look up assignee name for optimistic update
                if (newAssigneeId && loaderData.members) {
                    const assignee = loaderData.members.find((m) => m.id === newAssigneeId);
                    if (assignee) {
                        optimisticUpdate.assigneeName = assignee.name;
                    }
                } else {
                    optimisticUpdate.assigneeName = null;
                }
            }

            if (!payload) return;

            // Optimistic update: update state immediately
            handleTaskUpdated({
                ...draggedTask,
                ...optimisticUpdate,
            } as Task);

            // Then make the API call
            try {
                await api.patch(`/tasks/${draggedTask.id}`, payload);
                window.dispatchEvent(
                    new CustomEvent(TASKS_UPDATED_EVENT, {
                        detail: { workspaceId: workspaceIdNumber, projectId: draggedTask.projectId },
                    })
                );
            } catch (error) {
                toast.error("Couldn't save changes");
                refetchTasks();
            }
        },
        [displaySettings.groupBy, handleTaskUpdated, tasks, loaderData.members, refetchTasks]
    );

    const handleMemberSelect = useCallback(
        (nextUserId: number) => {
            navigate(`/workspace/${workspaceId}/members/${nextUserId}/tasks`);
        },
        [navigate, workspaceId]
    );

    return (
        <div className="flex h-full min-h-0 flex-col bg-white">
            <div className="flex items-center gap-2.5 border-b border-gray-200 px-6 py-2 text-sm">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <div className="flex items-center gap-1 font-semibold text-black">
                        <Briefcase size={16} />
                        <span>{loaderData.workspaceName}</span>
                    </div>
                    <ChevronRight size={16} className="text-gray-400" />
                    <DropdownMenu.Root>
                        <DropdownMenu.Trigger asChild>
                            <button
                                type="button"
                                className="inline-flex min-w-0 items-center gap-2 font-semibold text-black hover:cursor-pointer hover:bg-gray-50 rounded-md px-1 py-2 transition-colors">
                                <CircleUserRound size={16} className="text-black" />
                                <span className="truncate">{selectedMemberLabel}</span>
                                <ChevronDown size={14} className="shrink-0 text-gray-400" />
                            </button>
                        </DropdownMenu.Trigger>
                        <DropdownMenu.Portal>
                            <DropdownMenu.Content
                                align="start"
                                sideOffset={6}
                                className="z-20 w-56 rounded-lg border border-gray-200 bg-white p-1 shadow-lg">
                                {loaderData.members.map((member) => (
                                    <DropdownMenu.Item
                                        key={member.id}
                                        onSelect={() => handleMemberSelect(member.id)}
                                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm outline-none transition hover:cursor-pointer focus:bg-gray-50">
                                        <span className="truncate">{member.name}</span>
                                        {member.id === selectedUserId ? <Check size={14} className="text-black" /> : null}
                                    </DropdownMenu.Item>
                                ))}
                            </DropdownMenu.Content>
                        </DropdownMenu.Portal>
                    </DropdownMenu.Root>
                </div>
            </div>

            <div className="flex-1 min-h-0 overflow-hidden p-6">
                <div className="flex h-full min-h-0 flex-col gap-4">
                    <div className="shrink-0 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setCurrentTab('assigned')}
                                className={`inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold transition-colors hover:cursor-pointer ${currentTab === 'assigned'
                                    ? 'bg-gray-100 text-black'
                                    : 'text-gray-600 hover:bg-gray-50 hover:text-black'
                                    }`}>
                                Assigned
                            </button>
                            <button
                                type="button"
                                onClick={() => setCurrentTab('created')}
                                className={`inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold transition-colors hover:cursor-pointer ${currentTab === 'created'
                                    ? 'bg-gray-100 text-black'
                                    : 'text-gray-600 hover:bg-gray-50 hover:text-black'
                                    }`}>
                                Created
                            </button>
                        </div>

                        <div className="flex items-center gap-3">
                            <TaskDisplaySettings
                                workspaceId={workspaceIdNumber}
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
                                        {currentTab === 'assigned'
                                            ? `${selectedMemberLabel} has no assigned tasks`
                                            : `${selectedMemberLabel} created no tasks`}
                                    </h3>
                                </div>
                            </div>
                        ) : displaySettings.viewMode === 'list' ? (
                            <TaskList
                                tasks={visibleTasks}
                                workspaceId={workspaceIdNumber}
                                projectId={undefined}
                                assignees={loaderData.members}
                                isAssigneesLoading={false}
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
                                assignees={loaderData.members}
                                isAssigneesLoading={false}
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