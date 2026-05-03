import { useEffect, useMemo, useState } from 'react';
import { type LoaderFunctionArgs, useLoaderData, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
    Briefcase, ChevronRight, Hash, Calendar, CircleAlert, CircleDashed, CircleUserRound, Clock, Trash2, SquareAsterisk
} from 'lucide-react';
import api from '../api/axios';
import { type Project, type Task, type TaskEvent, type TaskEventChange } from '../types/domain';
import { formatDateShort, formatDateTime } from '../utils/dateHelpers';
import { type WorkspaceAssigneeOption } from '../components/modals/task/taskModalOptions';

const STATUS_LABELS: Record<string, string> = {
    todo: 'Todo',
    in_progress: 'In Progress',
    done: 'Done',
    canceled: 'Canceled',
};

const PRIORITY_LABELS: Record<string, string> = {
    none: 'No priority',
    low: 'Low',
    medium: 'Medium',
    high: 'High',
};

type TaskLoaderData = {
    workspaceId: string;
    projectId: string;
    taskId: string;
    workspaceName: string;
    project: Project | null;
    task: Task | null;
    events: TaskEvent[];
    assignees: WorkspaceAssigneeOption[];
};

export const taskLoader = async ({ params }: LoaderFunctionArgs): Promise<TaskLoaderData> => {
    const workspaceId = params.workspaceId ?? '';
    const projectId = params.projectId ?? '';
    const taskId = params.taskId ?? '';

    if (!workspaceId || !projectId || !taskId) {
        return {
            workspaceId,
            projectId,
            taskId,
            workspaceName: 'Workspace',
            project: null,
            task: null,
            events: [],
            assignees: [],
        };
    }

    try {
        const [workspaceResponse, projectResponse, taskResponse, eventsResponse, assigneesResponse] = await Promise.all([
            api.get(`/workspaces/${workspaceId}`),
            api.get(`/projects/${projectId}`),
            api.get(`/tasks/${taskId}`),
            api.get(`/tasks/${taskId}/events`),
            api.get<{ users?: WorkspaceAssigneeOption[] }>(`/workspaces/${workspaceId}/members?view=assignee`),
        ]);

        return {
            workspaceId,
            projectId,
            taskId,
            workspaceName: workspaceResponse.data?.workspace?.name ?? 'Workspace',
            project: projectResponse.data?.project ?? null,
            task: taskResponse.data?.task ?? null,
            events: eventsResponse.data?.events ?? [],
            assignees: assigneesResponse.data?.users ?? [],
        };
    } catch {
        return {
            workspaceId,
            projectId,
            taskId,
            workspaceName: 'Workspace',
            project: null,
            task: null,
            events: [],
            assignees: [],
        };
    }
};

export const TaskPage = () => {
    const loaderData = useLoaderData() as TaskLoaderData;
    const { workspaceId, projectId, taskId } = loaderData;
    const navigate = useNavigate();

    const workspaceName = loaderData.workspaceName;
    const [project, setProject] = useState<Project | null>(loaderData.project);
    const [task, setTask] = useState<Task | null>(loaderData.task);
    const [events, setEvents] = useState<TaskEvent[]>(loaderData.events);
    const assignees = loaderData.assignees;
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        setProject(loaderData.project);
        setTask(loaderData.task);
        setEvents(loaderData.events);
        
    }, [loaderData.workspaceId, loaderData.projectId, loaderData.taskId, loaderData.project, loaderData.task, loaderData.events]);

    const taskKey = useMemo(() => {
        if (!task) return 'Task';
        if (project?.keyPrefix && task.taskNumber) {
            return `${project.keyPrefix}-${task.taskNumber}`;
        }
        return `Task-${task.id}`;
    }, [project?.keyPrefix, task]);

    const fetchEvents = async () => {
        if (!taskId) return;

        try {
            const response = await api.get(`/tasks/${taskId}/events`);
            setEvents(response.data.events || []);
        } catch (error) {
            setEvents([]);
        }
    };

    const handleTaskUpdated = (updatedTask: Task) => {
        setTask(updatedTask);
        fetchEvents();
    };

    const handleDeleteTask = async () => {
        if (!workspaceId || !projectId || !taskId || isDeleting) return;
        if (!confirm('Delete this task?')) return;

        setIsDeleting(true);
        try {
            await api.delete(`/tasks/${taskId}`);
            toast.success('Task deleted');
            navigate(`/workspace/${workspaceId}/project/${projectId}`);
        } catch (error: any) {
            toast.error(error?.response?.data?.message || 'Unable to delete task');
        } finally {
            setIsDeleting(false);
        }
    };

    const getAssigneeName = (assigneeId: number | null) => {
        if (!assigneeId) return 'Unassigned';
        const match = assignees.find((assignee) => assignee.id === assigneeId);
        return match?.name || `User #${assigneeId}`;
    };

    const formatChangeValue = (field: string, value: string | null) => {
        if (!value) return 'None';

        if (field === 'status') {
            return STATUS_LABELS[value] || value;
        }

        if (field === 'priority') {
            return PRIORITY_LABELS[value] || value;
        }

        if (field === 'assigneeId') {
            const numericId = Number(value);
            if (Number.isNaN(numericId)) return 'Unassigned';
            return getAssigneeName(numericId);
        }

        if (field === 'dueDate') {
            return formatDateShort(value);
        }

        return value;
    };

    const formatChangeLabel = (change: TaskEventChange) => {
        const fieldLabelMap: Record<string, string> = {
            status: 'Status',
            priority: 'Priority',
            assigneeId: 'Assignee',
            dueDate: 'Due date',
            title: 'Title',
            description: 'Description',
        };

        const fieldLabel = fieldLabelMap[change.field] || 'Updated';
        const fromValue = formatChangeValue(change.field, change.from);
        const toValue = formatChangeValue(change.field, change.to);

        return `${fieldLabel}: ${fromValue} -> ${toValue}`;
    };

    const formatEventTitle = (event: TaskEvent) => {
        const actor = event.actorName || 'Someone';

        switch (event.eventType) {
            case 'task_created':
                return `${actor} created this task`;
            case 'task_resolved':
                return `${actor} resolved this task`;
            case 'task_reopened':
                return `${actor} reopened this task`;
            case 'title_changed':
                return `${actor} updated title`;
            case 'description_changed':
                return `${actor} updated description`;
            case 'status_changed':
                return `${actor} updated status`;
            case 'priority_changed':
                return `${actor} updated priority`;
            case 'assignee_changed':
                return `${actor} updated assignee`;
            case 'due_date_changed':
                return `${actor} updated due date`;
            default:
                return `${actor} updated this task`;
        }
    };

    if (!task) {
        return <div className="flex justify-center mt-20 text-gray-400">Task not found</div>;
    }

    return (
        <div className="flex h-full min-h-0 flex-col bg-white">
            <div className="flex items-center gap-2.5 px-6 py-4 border-b border-gray-200 text-sm">
                <div className="flex items-center gap-1 font-semibold text-black">
                    <Briefcase size={16} />
                    <span>{workspaceName}</span>
                </div>
                <ChevronRight size={16} className="text-gray-400" />
                <div className="flex items-center gap-1 font-semibold text-black">
                    <Hash size={16} className="text-black" />
                    <span>{project?.name || 'Project'}</span>
                </div>
                <ChevronRight size={16} className="text-gray-400" />
                <div className="flex items-center gap-1 font-semibold text-black">
                    <CircleDashed size={16} className="text-black" />
                    <span>{taskKey}</span>
                </div>
            </div>

            <div className="flex-1 min-h-0 overflow-auto p-6">
                <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 lg:flex-row">
                    <div className="flex min-w-0 flex-1 flex-col gap-6">
                        <div className="rounded-xl bg-white">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <h1 className="text-lg font-semibold text-black">{task.title}</h1>
                            </div>

                            <p className="mt-3 text-sm text-gray-500">
                                {task.description || 'No description provided yet'}
                            </p>
                        </div>

                        <div>
                            <h2 className="text-sm font-semibold text-black">Activity</h2>
                            {events.length === 0 ? (
                                <p className="mt-3 text-sm text-gray-400">No activity yet.</p>
                            ) : (
                                <div className="mt-3 space-y-4">
                                    {events.map((event) => (
                                        <div key={event.id} className="rounded-lg border border-gray-100 bg-gray-50/40 p-3">
                                            <div className="flex items-center justify-between gap-4">
                                                <p className="text-sm font-medium text-black">{formatEventTitle(event)}</p>
                                                <span className="text-xs text-gray-400">
                                                    {formatDateTime(event.createdAt)}
                                                </span>
                                            </div>
                                            {event.changes.length > 0 && (
                                                <div className="mt-2 space-y-1 text-sm text-gray-500">
                                                    {event.changes.map((change, index) => (
                                                        <div key={`${event.id}-${index}`}>{formatChangeLabel(change)}</div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="rounded-xl border border-gray-200 bg-white p-5">
                            <h2 className="text-sm font-semibold text-black">Comments</h2>
                            <p className="mt-2 text-sm text-gray-400">Comments are coming soon.</p>
                            <div className="mt-3">
                                <input
                                    type="text"
                                    disabled
                                    placeholder="Commenting is not available yet"
                                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-400"
                                />
                            </div>
                        </div>
                    </div>

                    <aside className="w-full max-w-sm">
                        <div className="rounded-xl border border-gray-200 bg-white p-5">
                            <h2 className="text-sm font-semibold text-black">Task properties</h2>

                            <div className="mt-4 space-y-3 text-sm text-gray-600">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <SquareAsterisk size={14} className="text-gray-400" />
                                        <span>Key</span>
                                    </div>
                                    <span className="font-medium text-black">{taskKey}</span>
                                </div>

                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <CircleDashed size={14} className="text-gray-400" />
                                        <span>Status</span>
                                    </div>
                                    <span className="font-medium text-black">{STATUS_LABELS[task.status] || task.status}</span>
                                </div>

                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <CircleAlert size={14} className="text-gray-400" />
                                        <span>Priority</span>
                                    </div>
                                    <span className="font-medium text-black">{PRIORITY_LABELS[task.priority] || task.priority}</span>
                                </div>

                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Calendar size={14} className="text-gray-400" />
                                        <span>Due date</span>
                                    </div>
                                    <span className="font-medium text-black">
                                        {task.dueDate ? formatDateShort(task.dueDate) : 'No due date'}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <CircleUserRound size={14} className="text-gray-400" />
                                        <span>Assignee</span>
                                    </div>
                                    <span className="font-medium text-black">{getAssigneeName(task.assigneeId)}</span>
                                </div>

                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Clock size={14} className="text-gray-400" />
                                        <span>Created</span>
                                    </div>
                                    <span className="font-medium text-black">{formatDateTime(task.createdAt)}</span>
                                </div>
                            </div>
                        </div>
                        <div className="mt-2.5 space-y-2">
                            
                            <button
                                type="button"
                                onClick={handleDeleteTask}
                                disabled={isDeleting}
                                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 hover:cursor-pointer transition disabled:cursor-not-allowed disabled:opacity-60">
                                <Trash2 size={14} />
                                Delete task
                            </button>
                        </div>
                    </aside>
                </div>
            </div>

            
        </div>
    );
};
