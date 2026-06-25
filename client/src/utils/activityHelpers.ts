import { STATUS_LABELS, PRIORITY_LABELS } from '../utils/taskView';
import type { TaskEvent } from '../types/domain';

export const formatDueDateLabel = (date: string | null): string => {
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

export const getMemberName = (
    memberId: string | null,
    members: Array<{ id: number; name: string }>
): string => {
    if (!memberId || memberId === 'null') return 'Unassigned';
    const member = members.find((m) => m.id === Number(memberId));
    return member?.name || `User #${memberId}`;
};

export const formatChangeValue = (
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

export const formatEventMessage = (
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

export const formatTimestamp = (date: string): string => {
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
