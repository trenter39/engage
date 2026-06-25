import { useMemo } from 'react';

import { ActivityGroupSection } from './ActivityGroupSection';

import type { TaskEvent, Comment } from '../types/domain';
import type { ActivityItem } from './types';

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
                return item.type === 'event'
                    ? item.data.actorId === selectedMemberId
                    : item.data.userId === selectedMemberId;
            })
            .sort(
                (a, b) =>
                    new Date(b.data.createdAt).getTime() - new Date(a.data.createdAt).getTime()
            );

        const groupsMap = new Map<string, ActivityItem[]>();

        const getGroupLabel = (isoDate: string) => {
            const now = new Date();
            const then = new Date(isoDate);
            const diffDays = Math.round(
                (new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() -
                    new Date(then.getFullYear(), then.getMonth(), then.getDate()).getTime()) /
                    (1000 * 60 * 60 * 24)
            );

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

        return Array.from(groupsMap.entries()).map(([label, items]) => ({ label, items }));
    }, [events, comments, selectedMemberId]);

    const totalItems = useMemo(
        () => activityFeed.reduce((sum, g) => sum + g.items.length, 0),
        activityFeed
    );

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
                {activityFeed.map((group) => (
                    <ActivityGroupSection
                        key={group.label}
                        label={group.label}
                        items={group.items}
                        workspaceId={workspaceId}
                        projectId={projectId}
                        members={members}
                    />
                ))}
            </div>
        </div>
    );
};
