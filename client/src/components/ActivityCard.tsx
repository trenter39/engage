import { useNavigate } from 'react-router-dom';

import UserInitials from './UserInitials';

import { getInitials } from '../utils/nameUtils';
import { formatEventMessage, formatTimestamp } from '../utils/activityHelpers';

import type { ActivityItem } from './types';

interface ActivityCardProps {
    item: ActivityItem;
    workspaceId: number;
    projectId: number;
    members: Array<{ id: number; name: string }>;
}

export const ActivityCard = ({ item, workspaceId, projectId, members }: ActivityCardProps) => {
    const navigate = useNavigate();
    const isEvent = item.type === 'event';
    const { taskId, createdAt, taskKey, taskTitle } = item.data;

    const actorName = isEvent ? item.data.actorName : item.data.userName;
    const actorAvatarColor = isEvent
        ? item.data.actorAvatarColor
        : item.data.userAvatarColor;
    const initials = getInitials(actorName || 'U');
    const timestamp = formatTimestamp(createdAt);

    const message = isEvent ? formatEventMessage(item.data, members) : 'commented';

    return (
        <div
            className="flex items-start gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors"
            onClick={() =>
                navigate(`/workspace/${workspaceId}/project/${projectId}/task/${taskId}`)
            }
        >
            <UserInitials initials={initials} size="xl" avatarColor={actorAvatarColor} />
            <div className="min-w-0 flex-1">
                <p className="text-sm leading-5 text-gray-600">
                    <span className="font-semibold text-gray-900">{actorName}</span> {message}
                    {' • '}
                    <span className="text-gray-400 text-xs">{timestamp}</span>
                </p>
                {item.type === 'comment' && (
                    <p className="text-sm text-gray-700 mt-1 truncate">{item.data.message}</p>
                )}
                <p className="flex items-center gap-2 text-xs mt-2">
                    <span className="font-bold text-gray-700 bg-gray-100 px-2 py-1 rounded">
                        {taskKey}
                    </span>
                    <span className="font-semibold text-sm text-black line-clamp-2">
                        {taskTitle}
                    </span>
                </p>
            </div>
        </div>
    );
};
