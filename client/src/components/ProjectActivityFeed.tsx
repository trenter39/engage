import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { type TaskEvent, type Comment } from '../types/domain';
import { STATUS_LABELS, PRIORITY_LABELS } from '../utils/taskView';

type ActivityItem =
    | { type: 'event'; data: TaskEvent & { taskKey: string; taskTitle: string } }
    | { type: 'comment'; data: Comment & { taskKey: string; taskTitle: string } };

interface ProjectActivityFeedProps {
    events: (TaskEvent & { taskKey: string; taskTitle: string })[];
    comments: (Comment & { taskKey: string; taskTitle: string })[];
    workspaceId: number;
    projectId: number;
    selectedMemberId: number | null;
    members: Array<{ id: number; name: string }>;
    hasNoTasks: boolean;
    onCreateTaskClick: () => void;
}

const getInitials = (name: string | null): string => {
    if (!name) return '?';
    const parts = name.split(' ').filter(Boolean);
    if (parts.length === 0) return '?';
    return parts
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();
};

const formatDueDateLabel = (date: string | null): string => {
    if (!date) return 'None';
    try {
        const d = new Date(date);
        return d.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
        });
    } catch {
        return date;
    }
};

const getMemberName = (
    memberId: string | null,
    members: Array<{ id: number; name: string }>
): string => {
    if (!memberId || memberId === 'null') return 'Unassigned';
    const member = members.find((m) => m.id === Number(memberId));
    return member?.name || `User #${memberId}`;
};

const formatChangeValue = (
    field: string,
    value: string | null,
    members: Array<{ id: number; name: string }> = []
): string => {
    if (!value) return 'None';

    if (field === 'status') {
        return STATUS_LABELS[value as keyof typeof STATUS_LABELS] || value;
    }

    if (field === 'priority') {
        return PRIORITY_LABELS[value as keyof typeof PRIORITY_LABELS] || value;
    }

    if (field === 'assigneeId') {
        return getMemberName(value, members);
    }

    if (field === 'dueDate') {
        return formatDueDateLabel(value);
    }

    return value;
};

const formatEventMessage = (
    event: TaskEvent,
    members: Array<{ id: number; name: string }> = []
): string => {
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
        const fromStatus = change.from
            ? STATUS_LABELS[change.from as keyof typeof STATUS_LABELS] || change.from
            : null;
        const toStatus = change.to
            ? STATUS_LABELS[change.to as keyof typeof STATUS_LABELS] || change.to
            : null;

        if (change.from && change.to) {
            return `moved from ${fromStatus} to ${toStatus}`;
        }

        if (change.to) {
            return `moved the task to ${toStatus}`;
        }

        return 'updated the task status';
    }

    if (change.field === 'priority') {
        const priorityLabel = formatChangeValue(change.field, change.to, members);
        return change.to ? `marked this task as ${priorityLabel}` : 'cleared the priority';
    }

    if (change.field === 'assigneeId') {
        const fromAssignee = change.from && change.from !== 'null' ? change.from : null;
        const toAssignee = change.to && change.to !== 'null' ? change.to : null;
        const isSelfAssignment = Boolean(change.to && Number(change.to) === event.actorId);
        const fromAssigneeName = getMemberName(fromAssignee, members);
        const toAssigneeName = getMemberName(toAssignee, members);

        if (!fromAssignee && toAssignee) {
            return isSelfAssignment ? 'self-assigned the task' : `assigned to ${toAssigneeName}`;
        }

        if (fromAssignee && !toAssignee) {
            return `unassigned the task from ${fromAssigneeName}`;
        }

        if (fromAssignee && toAssignee) {
            return `reassigned from ${fromAssigneeName} to ${toAssigneeName}`;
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

const formatTimestamp = (date: string): string => {
    try {
        const now = new Date();
        const then = new Date(date);
        const diffMs = now.getTime() - then.getTime();
        const diffSecs = Math.floor(diffMs / 1000);
        const diffMins = Math.floor(diffSecs / 60);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);

        if (diffSecs < 60) return 'just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays < 7) return `${diffDays}d ago`;

        return then.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: then.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
        });
    } catch {
        return 'recently';
    }
};

export const ProjectActivityFeed = ({
    events,
    comments,
    workspaceId,
    projectId,
    selectedMemberId,
    members,
    hasNoTasks,
    onCreateTaskClick,
}: ProjectActivityFeedProps) => {
    const navigate = useNavigate();
    const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

    type ActivityGroup = { label: string; items: ActivityItem[] };

    const activityFeed = useMemo(() => {
        const items: ActivityItem[] = [
            ...events
                .filter((e) => e.eventType !== 'comment_added')
                .map((e) => ({ type: 'event' as const, data: e })),
            ...comments.map((c) => ({ type: 'comment' as const, data: c })),
        ];

        const filtered = items
            .filter((item) => {
                if (selectedMemberId === null) return true;
                if (item.type === 'event') {
                    return item.data.actorId === selectedMemberId;
                } else {
                    return item.data.userId === selectedMemberId;
                }
            })
            .sort((a, b) => {
                const timeA = new Date(a.data.createdAt).getTime();
                const timeB = new Date(b.data.createdAt).getTime();
                return timeB - timeA; // Newest first
            });

        const groupsMap = new Map<string, ActivityItem[]>();

        const getLocalStartOfDay = (date: Date) => {
            const startOfDay = new Date(date);
            startOfDay.setHours(0, 0, 0, 0);
            return startOfDay;
        };

        const getCalendarDayDiff = (later: Date, earlier: Date) => {
            const laterStart = getLocalStartOfDay(later);
            const earlierStart = getLocalStartOfDay(earlier);
            return Math.round(
                (laterStart.getTime() - earlierStart.getTime()) / (1000 * 60 * 60 * 24)
            );
        };

        const getGroupLabel = (isoDate: string) => {
            const now = new Date();
            const then = new Date(isoDate);
            const diffDays = getCalendarDayDiff(now, then);

            if (diffDays === 0) return 'Today';
            if (diffDays === 1) return 'Yesterday';
            if (diffDays < 7) return `${diffDays} days ago`;
            if (diffDays < 30) {
                const weeks = Math.floor(diffDays / 7);
                return weeks === 1 ? '1 week ago' : `${weeks} weeks ago`;
            }
            const months = Math.floor(diffDays / 30);
            return months === 1 ? '1 month ago' : `${months} months ago`;
        };

        for (const item of filtered) {
            const label = getGroupLabel(item.data.createdAt);
            const arr = groupsMap.get(label) || [];
            arr.push(item);
            groupsMap.set(label, arr);
        }

        const groups: ActivityGroup[] = Array.from(groupsMap.entries()).map(([label, items]) => ({
            label,
            items,
        }));

        groups.sort((a, b) => {
            const aTime = new Date(a.items[0].data.createdAt).getTime();
            const bTime = new Date(b.items[0].data.createdAt).getTime();
            return bTime - aTime;
        });

        return groups;
    }, [events, comments, selectedMemberId]);

    const totalItems = activityFeed.reduce((sum, g) => sum + g.items.length, 0);

    if (totalItems === 0) {
        if (hasNoTasks) {
            return (
                <div className="flex h-full items-start justify-center pt-24">
                    <div className="w-full max-w-md p-6 text-center">
                        <h3 className="mb-2 text-lg font-medium">
                            Activity starts with your first task
                        </h3>
                        <p className="text-sm">
                            Create a task to kick off collaboration. Once work begins, updates will
                            appear here in your project activity timeline.
                        </p>
                        <button
                            type="button"
                            onClick={onCreateTaskClick}
                            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white transition-colors hover:cursor-pointer hover:bg-gray-800"
                        >
                            <span>+ Add new task</span>
                        </button>
                    </div>
                </div>
            );
        }

        return (
            <div className="flex h-full items-center justify-center">
                <p className="text-sm text-gray-400">No activity yet.</p>
            </div>
        );
    }

    return (
        <div className="overflow-auto">
            <div className="space-y-4">
                {activityFeed.map((group) => {
                    const isCollapsed = collapsedGroups.has(group.label);
                    const toggleCollapse = () => {
                        const newCollapsed = new Set(collapsedGroups);
                        if (isCollapsed) {
                            newCollapsed.delete(group.label);
                        } else {
                            newCollapsed.add(group.label);
                        }
                        setCollapsedGroups(newCollapsed);
                    };

                    return (
                        <div key={group.label} className="mb-2">
                            <button
                                onClick={toggleCollapse}
                                className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 font-semibold hover:bg-gray-50 rounded transition-colors w-full"
                            >
                                <ChevronDown
                                    size={16}
                                    className={`text-gray-400 transition-transform ${
                                        isCollapsed ? '-rotate-90' : ''
                                    }`}
                                />
                                {group.label}
                            </button>
                            {!isCollapsed && (
                                <div className="space-y-3 mt-2">
                                    {group.items.map((item) => {
                                        if (item.type === 'event') {
                                            const event = item.data;
                                            const actorName = event.actorName || 'Someone';
                                            const initials = getInitials(actorName);
                                            const message = formatEventMessage(event, members);
                                            const timestamp = formatTimestamp(event.createdAt);

                                            return (
                                                <div
                                                    key={`event-${event.id}`}
                                                    className="flex items-start gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors"
                                                    onClick={() =>
                                                        navigate(
                                                            `/workspace/${workspaceId}/project/${projectId}/task/${event.taskId}`
                                                        )
                                                    }
                                                >
                                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-200 text-xs font-semibold text-gray-700">
                                                        {initials}
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-sm leading-5 text-gray-600">
                                                            <span className="font-semibold text-gray-900">
                                                                {actorName}
                                                            </span>{' '}
                                                            {message}
                                                            {' • '}
                                                            <span className="text-gray-400 text-xs">
                                                                {timestamp}
                                                            </span>
                                                        </p>
                                                        <p className="flex items-center gap-2 text-xs mt-1">
                                                            <span className="font-bold text-gray-700 bg-gray-100 px-2 py-1 rounded">
                                                                {event.taskKey}
                                                            </span>
                                                            <span className="font-semibold text-sm text-black line-clamp-2">
                                                                {event.taskTitle}
                                                            </span>
                                                        </p>
                                                    </div>
                                                </div>
                                            );
                                        }

                                        const comment = item.data;
                                        const userName = comment.userName || 'Someone';
                                        const initials = getInitials(userName);
                                        const timestamp = formatTimestamp(comment.createdAt);

                                        return (
                                            <div
                                                key={`comment-${comment.id}`}
                                                className="flex items-start gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors"
                                                onClick={() =>
                                                    navigate(
                                                        `/workspace/${workspaceId}/project/${projectId}/task/${comment.taskId}`
                                                    )
                                                }
                                            >
                                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-200 text-xs font-semibold text-gray-700">
                                                    {initials}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-sm leading-5 text-gray-600">
                                                        <span className="font-semibold text-gray-900">
                                                            {userName}
                                                        </span>{' '}
                                                        commented{' • '}
                                                        <span className="text-gray-400 text-xs">
                                                            {timestamp}
                                                        </span>
                                                    </p>
                                                    <p className="text-sm text-gray-700 mt-1 truncate">
                                                        {comment.message}
                                                    </p>
                                                    <p className="flex items-center gap-2 text-xs text-gray-400 mt-1">
                                                        <span className="font-bold text-gray-700 bg-gray-100 px-2 py-1 rounded">
                                                            {comment.taskKey}
                                                        </span>
                                                        <span className="font-semibold text-sm text-black line-clamp-2">
                                                            {comment.taskTitle}
                                                        </span>
                                                    </p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
