import { LineChart, UsersRound, LinkIcon, Settings } from 'lucide-react';
import { NavItem } from './NavItem';

interface WorkspaceMenuProps {
    activeWorkspaceId: number | null;
    isOpen: boolean;
    currentPathname: string;
    onDashboardClick: () => void;
    onMembersClick: () => void;
    onSettingsClick: () => void;
    onInviteClick: () => void;
}

export const WorkspaceMenu = ({
    activeWorkspaceId, isOpen, currentPathname,
    onDashboardClick, onMembersClick, onSettingsClick, onInviteClick,
}: WorkspaceMenuProps) => {
    if (!activeWorkspaceId || !isOpen) return null;

    return (
        // Workspace menu with dashboard, members, invite link and settings
        <div className="mb-1 px-3">
            <div className="space-y-0.5">
                <NavItem
                    icon={<LineChart size={14} />}
                    label="Dashboard"
                    isActive={currentPathname === `/workspace/${activeWorkspaceId}/dashboard`}
                    onClick={onDashboardClick}
                />
                <NavItem
                    icon={<UsersRound size={14} />}
                    label="Members"
                    isActive={currentPathname === `/workspace/${activeWorkspaceId}/members`}
                    onClick={onMembersClick}
                />
                <NavItem
                    icon={<Settings size={14} />}
                    label="Settings"
                    isActive={currentPathname === `/workspace/${activeWorkspaceId}/settings`}
                    onClick={onSettingsClick}
                />
                <NavItem
                    icon={<LinkIcon size={14} />}
                    label="Invite"
                    onClick={onInviteClick}
                />
            </div>
        </div>
    );
};
