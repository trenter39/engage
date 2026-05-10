import axios from 'axios';
import toast from 'react-hot-toast';
import { useEffect, useMemo, useState } from 'react';
import { useLoaderData, useNavigate } from 'react-router-dom';
import {
    Briefcase, ChevronRight, Hash, CircleDashed
} from 'lucide-react';
import TextareaAutosize from 'react-textarea-autosize';
import api from '../api/axios';
import { type Project, type Task, type TaskEvent } from '../types/domain';
import { formatDateShort } from '../utils/dateHelpers';
import { TaskPropertiesPanel } from '../components/TaskPropertiesPanel';
import { type TaskLoaderData } from './taskLoader';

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

const TASK_TITLE_MAX_LENGTH = 255;

const normalizeText = (value: string) => value.trim();

const getInitials = (name: string | null | undefined): string => {
    if (!name) return 'U';

    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join('') || 'U';
};

const formatDueDateLabel = (dateString: string | null): string => {
    if (!dateString) return 'None';

    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return 'None';

    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
    }).format(date);
};

const formatActivityTimestamp = (dateString: string): string => {
    const createdAt = new Date(dateString);
    if (Number.isNaN(createdAt.getTime())) return '-';

    const elapsedMinutes = Math.max(0, Math.floor((Date.now() - createdAt.getTime()) / 60000));

    if (elapsedMinutes < 1) return 'right now';
    if (elapsedMinutes < 60) return `${elapsedMinutes}m ago`;

    const elapsedHours = Math.floor(elapsedMinutes / 60);
    if (elapsedHours < 24) return `${elapsedHours}h ago`;

    const elapsedDays = Math.floor(elapsedHours / 24);
    if (elapsedDays < 7) return `${elapsedDays}d ago`;

    return formatDateShort(dateString);
};

const sortEventsOldestFirst = (items: TaskEvent[]): TaskEvent[] => (
    [...items].sort((left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime())
);

export const TaskPage = () => {
    const loaderData = useLoaderData() as TaskLoaderData;
    const { workspaceId, projectId, taskId } = loaderData;
    const navigate = useNavigate();

    const workspaceName = loaderData.workspaceName;
    const [project, setProject] = useState<Project | null>(loaderData.project);
    const [task, setTask] = useState<Task | null>(loaderData.task);
    const [events, setEvents] = useState<TaskEvent[]>(sortEventsOldestFirst(loaderData.events));
    const assignees = loaderData.assignees;
    const [isDeleting, setIsDeleting] = useState(false);
    const [editTitle, setEditTitle] = useState(task?.title ?? '');
    const [editDescription, setEditDescription] = useState(task?.description ?? '');
    const [isUpdatingProperty, setIsUpdatingProperty] = useState(false);

    useEffect(() => {
        setProject(loaderData.project);
        setTask(loaderData.task);
        setEvents(sortEventsOldestFirst(loaderData.events));
        setEditTitle(loaderData.task?.title ?? '');
        setEditDescription(loaderData.task?.description ?? '');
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
            setEvents(sortEventsOldestFirst(response.data.events || []));
        } catch {
            setEvents([]);
        }
    };

    const getAssigneeName = (assigneeId: number | null) => {
        if (!assigneeId) return 'Unassigned';
        const match = assignees.find((assignee) => assignee.id === assigneeId);
        return match?.name || `User #${assigneeId}`;
    };

    const getStatusLabel = (status: string | null) => {
        if (!status) return 'None';
        return STATUS_LABELS[status] || status;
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
            return formatDueDateLabel(value);
        }

        return value;
    };

    const formatEventMessage = (event: TaskEvent) => {
        const change = event.changes[0] ?? null;

        if (event.eventType === 'task_created') {
            return 'created the task';
        }

        if (!change) {
            switch (event.eventType) {
                case 'task_resolved':
                    return 'resolved the task';
                case 'task_reopened':
                    return 'reopened the task';
                default:
                    return 'updated the task';
            }
        }

        if (change.field === 'title') {
            return `changed title to ${change.to || 'Untitled'}`;
        }

        if (change.field === 'description') {
            return change.to ? 'updated the description' : 'cleared the description';
        }

        if (change.field === 'status') {
            const fromStatus = getStatusLabel(change.from);
            const toStatus = getStatusLabel(change.to);

            if (change.from && change.to) {
                return `moved from ${fromStatus} to ${toStatus}`;
            }

            if (change.to) {
                return `moved the task to ${toStatus}`;
            }

            return 'updated the task status';
        }

        if (change.field === 'priority') {
            const priorityLabel = formatChangeValue(change.field, change.to);
            return change.to ? `marked this task as ${priorityLabel}` : 'cleared the priority';
        }

        if (change.field === 'assigneeId') {
            const fromAssignee = change.from ? getAssigneeName(Number(change.from)) : null;
            const toAssignee = change.to ? getAssigneeName(Number(change.to)) : null;
            const isSelfAssignment = Boolean(change.to && Number(change.to) === event.actorId);

            if (!change.from && change.to) {
                return isSelfAssignment
                    ? 'self-assigned the task'
                    : `assigned to ${toAssignee}`;
            }

            if (change.from && !change.to) {
                return `unassigned the task from ${fromAssignee}`;
            }

            if (change.from && change.to) {
                return `reassigned from ${fromAssignee} to ${toAssignee}`;
            }

            return 'updated the assignee';
        }

        if (change.field === 'dueDate') {
            const fromDate = formatDueDateLabel(change.from);
            const toDate = formatDueDateLabel(change.to);

            if (change.from && change.to) {
                return `changed the due date from ${fromDate} to ${toDate}`;
            }

            if (change.to) {
                return `set the due date to ${toDate}`;
            }

            return 'removed the due date';
        }

        return 'updated the task';
    };

    const handleUpdateTask = async (field: 'title' | 'description', value: string) => {
        if (!task) return;

        const normalizedValue = normalizeText(value);

        if (field === 'title') {
            if (!normalizedValue || normalizedValue === task.title) {
                setEditTitle(task.title);
                return;
            }

            if (normalizedValue.length > TASK_TITLE_MAX_LENGTH) {
                toast.error(`Title cannot exceed ${TASK_TITLE_MAX_LENGTH} characters`);
                setEditTitle(task.title);
                return;
            }
        }

        if (field === 'description') {
            if (!normalizedValue) {
                setEditDescription(task.description ?? '');
                return;
            }

            if (normalizedValue === (task.description ?? '').trim()) {
                setEditDescription(task.description ?? '');
                return;
            }
        }

        try {
            const response = await api.patch(`/tasks/${taskId}`, { [field]: normalizedValue });
            setTask(response.data.task);
            if (field === 'title') setEditTitle(response.data.task.title);
            if (field === 'description') setEditDescription(response.data.task.description ?? '');
            toast.success(`${field.charAt(0).toUpperCase() + field.slice(1)} updated`);
            fetchEvents();
        } catch {
            toast.error("Couldn't save changes");
            if (field === 'title') setEditTitle(task.title);
            if (field === 'description') setEditDescription(task.description ?? '');
        }
    };

    const handleUpdateProperty = async (field: string, value: unknown) => {
        if (!task || isUpdatingProperty) return;

        setIsUpdatingProperty(true);
        try {
            const response = await api.patch(`/tasks/${taskId}`, { [field]: value });
            setTask(response.data.task);
            toast.success('Updated');
            fetchEvents();
        } catch {
            toast.error("Couldn't save changes");
        } finally {
            setIsUpdatingProperty(false);
        }
    };

    const handleDeleteTask = async () => {
        if (!workspaceId || !projectId || !taskId || isDeleting) return;
        if (!confirm('Delete this task?')) return;

        setIsDeleting(true);
        try {
            await api.delete(`/tasks/${taskId}`);
            toast.success('Task deleted');
            navigate(`/workspace/${workspaceId}/project/${projectId}`);
        } catch (error: unknown) {
            const message = axios.isAxiosError(error)
                ? error.response?.data?.message || 'Unable to delete task'
                : 'Unable to delete task';
            toast.error(message);
        } finally {
            setIsDeleting(false);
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

            <div className="flex-1 min-h-0 flex flex-col md:flex-row md:overflow-hidden">
                <div className="order-2 md:order-1 flex-1 min-h-0 overflow-auto p-6">
                    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
                        <div className="flex min-w-0 flex-1 flex-col gap-2 w-full">
                            <div>
                                <div className="group relative">
                                    <input
                                        maxLength={TASK_TITLE_MAX_LENGTH}
                                        className="w-full text-xl font-semibold text-black bg-transparent border-none outline-none focus:ring-0 p-0 rounded transition-colors"
                                        value={editTitle}
                                        onChange={(e) => setEditTitle(e.target.value)}
                                        onBlur={() => handleUpdateTask('title', editTitle)}
                                        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                                        placeholder="Task title"
                                    />
                                </div>

                                <div className="mt-4">
                                    <TextareaAutosize
                                        minRows={2}
                                        className="w-full overflow-hidden text-base text-gray-600 bg-transparent border-none outline-none focus:ring-0 p-0 resize-none rounded transition-colors"
                                        value={editDescription}
                                        onChange={(e) => setEditDescription(e.target.value)}
                                        onBlur={() => handleUpdateTask('description', editDescription)}
                                        placeholder="Task description"
                                    />
                                </div>
                            </div>

                            <div className='pt-4 border-t border-gray-200 mb-4'>
                                <h2 className="text-base font-semibold text-black">Activity</h2>
                                {events.length === 0 ? (
                                    <p className="mt-3 text-sm text-gray-400">No activity yet.</p>
                                ) : (
                                    <div className="mt-4 space-y-3">
                                        {events.map((event) => {
                                            const actorName = event.actorName || 'Someone';
                                            const initials = getInitials(actorName);
                                            const message = formatEventMessage(event);

                                            return (
                                                <div
                                                    key={event.id}
                                                    className="flex items-center gap-3 bg-white px-2 py-1"
                                                >
                                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-200 text-[12px] font-semibold text-gray-700">
                                                        {initials}
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-sm leading-6 text-gray-600">
                                                            <span className="font-semibold text-gray-900">{actorName}</span>{' '}
                                                            {message}
                                                        </p>
                                                    </div>
                                                    <span className="shrink-0 pt-0.5 text-xs font-medium text-gray-400">
                                                        {formatActivityTimestamp(event.createdAt)}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            <div className="pt-4 border-t border-gray-200">
                                <h2 className="text-base font-semibold text-black">Comments</h2>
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
                    </div>
                </div>
                <div className="order-1 md:order-2 border-b border-gray-200 md:border-b-0 md:border-l">
                    <TaskPropertiesPanel
                        task={task}
                        assignees={assignees}
                        isUpdating={isUpdatingProperty}
                        onUpdate={handleUpdateProperty}
                        onDelete={handleDeleteTask}
                    />
                </div>
            </div>
        </div>
    );
};
