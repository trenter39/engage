import api from '../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLoaderData } from 'react-router-dom';
import { Briefcase, Loader2, CircleDotDashed, ChevronRight } from 'lucide-react';
import { type DropResult } from '@hello-pangea/dnd';

import { TaskList } from '../components/TaskList';
import { TaskBoard } from '../components/TaskBoard';
import { TaskDisplaySettings } from '../components/TaskDisplaySettings';

import { useUserTasks, type TaskType } from '../hooks/useUserTasks';
import { useWorkspaceMembers } from '../hooks/useWorkspaceMembers';

import { TASKS_UPDATED_EVENT } from '../constants/events';

import type { Task, TaskPriority, TaskStatus } from '../types/domain';
import {
    type DisplaySettings,
    filterTasksByCompletion,
    DEFAULT_SETTINGS,
} from '../types/taskDisplay';
import { type MyTasksLoaderData } from './loaders/MyTasksPage.loader';

const readStoredSettings = (workspaceId: string): DisplaySettings => {
    try {
        const raw = localStorage.getItem(`my-tasks-view-settings:${workspaceId}`);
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

export const MyTasksPage = () => {
    const loaderData = useLoaderData() as MyTasksLoaderData;
    const { workspaceId, workspaceName, projects } = loaderData;
    const workspaceIdNumber = Number(workspaceId);

    const [currentTab, setCurrentTab] = useState<TaskType>('assigned');
    const [displayPopoverOpen, setDisplayPopoverOpen] = useState(false);
    const [displaySettings, setDisplaySettings] = useState<DisplaySettings>(() =>
        readStoredSettings(workspaceId)
    );

    const {
        tasks: assignedTasks,
        isLoading: isAssignedLoading,
        error: assignedError,
        handleTaskUpdated: handleAssignedTaskUpdated,
        handleTaskDeleted: handleAssignedTaskDeleted,
        refetchTasks: refetchAssignedTasks,
    } = useUserTasks(workspaceIdNumber, 'assigned');
    const {
        tasks: createdTasks,
        isLoading: isCreatedLoading,
        error: createdError,
        handleTaskUpdated: handleCreatedTaskUpdated,
        handleTaskDeleted: handleCreatedTaskDeleted,
        refetchTasks: refetchCreatedTasks,
    } = useUserTasks(workspaceIdNumber, 'created');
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
    const { members, isLoading: isMembersLoading } = useWorkspaceMembers(workspaceIdNumber);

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

    // Save display settings to localStorage
    useEffect(() => {
        localStorage.setItem(
            `my-tasks-view-settings:${workspaceId}`,
            JSON.stringify(displaySettings)
        );
    }, [workspaceId, displaySettings]);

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

    // Filter tasks by project if selected
    const filteredByProject = useMemo(() => {
        if (!displaySettings.selectedProjectId) {
            return tasks;
        }
        return tasks.filter((task) => task.projectId === displaySettings.selectedProjectId);
    }, [tasks, displaySettings.selectedProjectId]);

    // Filter tasks by completion status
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
                if (newAssigneeId && members) {
                    const assignee = members.find((m) => m.id === newAssigneeId);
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
            members,
            refreshAllTasks,
            workspaceIdNumber,
        ]
    );

    return (
        <div className="flex h-full min-h-0 flex-col bg-white">
            {/* Header */}
            <div className="flex items-center gap-2.5 border-b border-gray-200 px-6 py-4 text-sm">
                <div className="flex items-center gap-2.5 flex-1">
                    <div className="flex items-center gap-1 font-semibold text-black">
                        <Briefcase size={16} />
                        <span>{workspaceName}</span>
                    </div>
                    <ChevronRight size={16} className="text-gray-400" />
                    <div className="flex items-center gap-1 font-semibold text-black">
                        <CircleDotDashed size={16} className="text-black" />
                        <span>My tasks</span>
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
                                projectList={projects}
                                displayPopoverOpen={displayPopoverOpen}
                                setDisplayPopoverOpen={setDisplayPopoverOpen}
                            />
                        </div>
                    </div>

                    {/* Content Area */}
                    <div className="min-h-0 flex-1 overflow-auto">
                        {isLoading ? (
                            <div className="flex items-center justify-center h-64">
                                <Loader2 className="animate-spin text-gray-400" size={32} />
                            </div>
                        ) : visibleTasks.length === 0 ? (
                            <div className="flex h-full items-start justify-center pt-24">
                                <div className="w-full max-w-md p-6 text-center">
                                    <h3 className="mb-2 text-lg font-medium">
                                        {currentTab === 'assigned'
                                            ? 'No tasks assigned to you'
                                            : 'You have not created any tasks'}
                                    </h3>
                                    <p className="text-sm text-gray-600">
                                        {currentTab === 'assigned'
                                            ? 'Choose a project in the workspace and create a task there, or ask a teammate to assign one to you.'
                                            : 'Choose a project in the workspace and create a new task there - tasks you create will appear here.'}
                                    </p>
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
                                onTaskUpdated={handleWorkspaceTaskUpdated}
                                onTaskDeleted={handleWorkspaceTaskDeleted}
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
