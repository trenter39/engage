import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

import { ActivityCard } from './ActivityCard';

import type { ActivityItem } from './types';

interface ActivityGroupSectionProps {
    label: string;
    items: ActivityItem[];
    workspaceId: number;
    projectId: number;
    members: Array<{ id: number; name: string }>;
}

export const ActivityGroupSection = ({
    label,
    items,
    workspaceId,
    projectId,
    members,
}: ActivityGroupSectionProps) => {
    const [isCollapsed, setIsCollapsed] = useState(false);

    return (
        <div className="mb-2">
            <button
                onClick={() => setIsCollapsed(!isCollapsed)}
                className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 font-semibold hover:bg-gray-50 rounded transition-colors w-full"
            >
                <ChevronDown
                    size={16}
                    className={`text-gray-400 transition-transform ${isCollapsed ? '-rotate-90' : ''}`}
                />
                {label}
            </button>
            {!isCollapsed && (
                <div className="space-y-3 mt-2">
                    {items.map((item) => (
                        <ActivityCard
                            key={`${item.type}-${item.data.id}`}
                            item={item}
                            workspaceId={workspaceId}
                            projectId={projectId}
                            members={members}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};
