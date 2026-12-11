import api from '../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLoaderData, useNavigate, useParams } from 'react-router-dom';
import {
    Briefcase,
    Check,
    ChevronDown,
    ChevronRight,
    CircleUserRound,
    Loader2,
} from 'lucide-react';
import { type DropResult } from '@hello-pangea/dnd';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';

import { TaskList } from '../components/TaskList';
import { TaskBoard } from '../components/TaskBoard';
import { TaskDisplaySettings } from '../components/TaskDisplaySettings';

import { useUserTasks, type TaskType } from '../hooks/useUserTasks';

import { TASKS_UPDATED_EVENT } from '../constants/events';

import {
    type DisplaySettings,
    DEFAULT_SETTINGS,
    filterTasksByCompletion,
} from '../types/taskDisplay';
import { type UserTasksLoaderData } from './loaders/UserTasksPage.loader';
import type { Task, TaskPriority, TaskStatus } from '../types/domain';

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
            viewMode:
                parsed.viewMode === 'list' || parsed.viewMode === 'board'
                    ? parsed.viewMode
                    : DEFAULT_SETTINGS.viewMode,
            groupBy:
                parsed.groupBy === 'status' ||
                parsed.groupBy === 'priority' ||
                parsed.groupBy === 'assignee'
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
            sortDirection:
                parsed.sortDirection === 'asc' || parsed.sortDirection === 'desc'
                    ? parsed.sortDirection
                    : DEFAULT_SETTINGS.sortDirection,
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

    const {
        tasks: assignedTasks,
        isLoading: isAssignedLoading,
        error: assignedError,
        handleTaskUpdated: handleAssignedTaskUpdated,
        handleTaskDeleted: handleAssignedTaskDeleted,
        refetchTasks: refetchAssignedTasks,
    } = useUserTasks(workspaceIdNumber, 'assigned', selectedUserId);
    const {
        tasks: createdTasks,
        isLoading: isCreatedLoading,
        error: createdError,
        handleTaskUpdated: handleCreatedTaskUpdated,
        handleTaskDeleted: handleCreatedTaskDeleted,
        refetchTasks: refetchCreatedTasks,
    } = useUserTasks(workspaceIdNumber, 'created', selectedUserId);
    const tasks = currentTab === 'assigned' ? assignedTasks : createdTasks;
    const otherTasks = currentTab === 'assigned' ? createdTasks : assignedTasks;
    const isLoading = currentTab === 'assigned' ? isAssignedLoading : isCreatedLoading;
    const isOtherLoading = currentTab === 'assigned' ? isCreatedLoading : isAssignedLoading;
    const error = currentTab === 'assigned' ? assignedError : createdError;
    const otherError = currentTab === 'assigned' ? createdError : assignedError;
    const handleTaskUpdated =
        currentTab === 'assigned' ? handleAssignedTaskUpdated : handleCreatedTaskUpdated;
    const handleTaskDeleted =
        currentTab === 'assigned' ? handleAssignedTaskDeleted : handleCreatedTaskDeleted;
    const refetchOtherTasks =
        currentTab === 'assigned' ? refetchCreatedTasks : refetchAssignedTasks;

    const refreshAllTasks = useCallback(() => {
        void refetchAssignedTasks();
        void refetchCreatedTasks();
    }, [refetchAssignedTasks, refetchCreatedTasks]);

    const handleWorkspaceTaskUpdated = useCallback(
        (updatedTask: Task) => {
            handleTaskUpdated(updatedTask);
            refreshAllTasks();
        },
        [handleTaskUpdated, refreshAllTasks]
    );

    const handleWorkspaceTaskDeleted = useCallback(
        async (taskId: number) => {
            await handleTaskDeleted(taskId);
            await refetchOtherTasks();
        },
        [handleTaskDeleted, refetchOtherTasks]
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
        localStorage.setItem(
            `user-tasks-view-settings:${workspaceId}:${userId}`,
            JSON.stringify(displaySettings)
        );
    }, [workspaceId, userId, displaySettings]);

    useEffect(() => {
        const handleTasksUpdated = (event: Event) => {
            const customEvent = event as CustomEvent<{ workspaceId?: number }>;
            const updatedWorkspaceId = customEvent.detail?.workspaceId;

            if (updatedWorkspaceId && updatedWorkspaceId !== workspaceIdNumber) {
                return;
            }

            refreshAllTasks();
        };

        window.addEventListener(TASKS_UPDATED_EVENT, handleTasksUpdated);
        return () => window.removeEventListener(TASKS_UPDATED_EVENT, handleTasksUpdated);
    }, [refreshAllTasks, workspaceIdNumber]);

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

    const filteredOtherTasks = useMemo(() => {
        if (!displaySettings.selectedProjectId) {
            return otherTasks;
        }

        return otherTasks.filter((task) => task.projectId === displaySettings.selectedProjectId);
    }, [otherTasks, displaySettings.selectedProjectId]);

    const visibleOtherTasks = useMemo(
        () => filterTasksByCompletion(filteredOtherTasks, displaySettings.completedTasks),
        [filteredOtherTasks, displaySettings.completedTasks]
    );

    const currentTabCount = isLoading || error ? null : visibleTasks.length;
    const otherTabCount = isOtherLoading || otherError ? null : visibleOtherTasks.length;
    const assignedCount = currentTab === 'assigned' ? currentTabCount : otherTabCount;
    const createdCount = currentTab === 'created' ? currentTabCount : otherTabCount;

    const handleDisplaySettingsChange = useCallback((newSettings: DisplaySettings) => {
        setDisplaySettings(newSettings);
    }, []);

    const handleBoardDragEnd = useCallback(
        async (result: DropResult) => {
            const { destination, source, draggableId } = result;

            if (!destination) return;
            if (
                destination.droppableId === source.droppableId &&
                destination.index === source.index
            )
                return;

            const draggedTask = tasks.find((task) => task.id.toString() === draggableId);
            if (!draggedTask) return;

            const groupBy = displaySettings.groupBy;
            let payload: {
                status?: TaskStatus;
                priority?: TaskPriority;
                assigneeId?: number | null;
            } | null = null;
            let optimisticUpdate: Partial<Task> = {};

            if (groupBy === 'status') {
                payload = { status: destination.droppableId as TaskStatus };
                optimisticUpdate = { status: destination.droppableId as TaskStatus };
            } else if (groupBy === 'priority') {
                const priorityValue = destination.droppableId.split(':')[1] as TaskPriority;
                payload = { priority: priorityValue };
                optimisticUpdate = { priority: priorityValue };
            } else if (groupBy === 'assignee') {
                const newAssigneeId =
                    destination.droppableId === 'assignee:unassigned'
                        ? null
                        : Number(destination.droppableId.split(':')[1]);
                payload = { assigneeId: newAssigneeId };
                optimisticUpdate = { assigneeId: newAssigneeId };

                // Look up assignee name for optimistic update
                if (newAssigneeId && loaderData.members) {
                    const assignee = loaderData.members.find((m) => m.id === newAssigneeId);
                    if (assignee) {
                        optimisticUpdate.assigneeName = assignee.name;
                        optimisticUpdate.assigneeAvatarColor = assignee.avatarColor;
                    }
                } else {
                    optimisticUpdate.assigneeName = null;
                    optimisticUpdate.assigneeAvatarColor = null;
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
                        detail: {
                            workspaceId: workspaceIdNumber,
                            projectId: draggedTask.projectId,
                        },
                    })
                );
            } catch (error: unknown) {
                const message = isAxiosError(error)
                    ? error?.response?.data?.error || "Couldn't save any changes"
                    : "Couldn't save any changes";
                toast.error(message);
                refreshAllTasks();
            }
        },
        [
            displaySettings.groupBy,
            handleTaskUpdated,
            tasks,
            loaderData.members,
            refreshAllTasks,
            workspaceIdNumber,
        ]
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
                                className="inline-flex min-w-0 items-center gap-2 font-semibold text-black hover:cursor-pointer hover:bg-gray-50 rounded-md px-1 py-2 transition-colors"
                            >
                                <CircleUserRound size={16} className="text-black" />
                                <span className="truncate">{selectedMemberLabel}</span>
                                <ChevronDown size={14} className="shrink-0 text-gray-400" />
                            </button>
                        </DropdownMenu.Trigger>
                        <DropdownMenu.Portal>
                            <DropdownMenu.Content
                                align="start"
                                sideOffset={6}
                                className="z-20 w-56 rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
                            >
                                {loaderData.members.map((member) => (
                                    <DropdownMenu.Item
                                        key={member.id}
                                        onSelect={() => handleMemberSelect(member.id)}
                                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm outline-none transition hover:cursor-pointer focus:bg-gray-50"
                                    >
                                        <span className="truncate">{member.name}</span>
                                        {member.id === selectedUserId ? (
                                            <Check size={14} className="text-black" />
                                        ) : null}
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
                                className={`relative inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold transition-colors hover:cursor-pointer ${
                                    currentTab === 'assigned'
                                        ? 'bg-gray-100 text-black'
                                        : 'text-gray-600 hover:bg-gray-50 hover:text-black'
                                }`}
                            >
                                Assigned
                                {assignedCount !== null && (
                                    <span className="absolute -right-2 -top-2 inline-flex size-5 items-center justify-center rounded-full bg-gray-200 text-xs leading-none text-gray-700 ring-2 ring-white">
                                        {assignedCount}
                                    </span>
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={() => setCurrentTab('created')}
                                className={`relative inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold transition-colors hover:cursor-pointer ${
                                    currentTab === 'created'
                                        ? 'bg-gray-100 text-black'
                                        : 'text-gray-600 hover:bg-gray-50 hover:text-black'
                                }`}
                            >
                                Created
                                {createdCount !== null && (
                                    <span className="absolute -right-2 -top-2 inline-flex size-5 items-center justify-center rounded-full bg-gray-200 text-xs leading-none text-gray-700 ring-2 ring-white">
                                        {createdCount}
                                    </span>
                                )}
                            </button>
                        </div>

                        <div className="flex items-center gap-3">
                            <TaskDisplaySettings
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
                                onTaskUpdated={handleWorkspaceTaskUpdated}
                                onTaskDeleted={handleWorkspaceTaskDeleted}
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
                                onTaskUpdated={handleWorkspaceTaskUpdated}
                                onTaskDeleted={handleWorkspaceTaskDeleted}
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
