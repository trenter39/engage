import { CircleDotDashed, UserRound } from 'lucide-react';
import { NavItem } from './NavItem';

interface SidebarBottomNavProps {
    currentPathname: string;
    onAccountClick: () => void;
    activeWorkspaceId?: number | null;
    onMyTasksClick?: () => void;
}

export const SidebarBottomNav = ({
    currentPathname,
    onAccountClick,
    activeWorkspaceId,
    onMyTasksClick,
}: SidebarBottomNavProps) => {
    return (
        <div className="mt-auto px-3 py-4 pt-4 space-y-0.5">
            {activeWorkspaceId && (
                <NavItem
                    icon={<CircleDotDashed size={14} />}
                    label="My Tasks"
                    isActive={currentPathname === `/workspace/${activeWorkspaceId}/my-tasks`}
                    onClick={onMyTasksClick}
                />
            )}
            <NavItem
                icon={<UserRound size={14} />}
                label="Account"
                isActive={currentPathname === '/account'}
                onClick={onAccountClick}
            />
        </div>
    );
};
