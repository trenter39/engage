import { LineChart, UsersRound, LinkIcon, Settings } from 'lucide-react';
import { NavItem } from './NavItem';

interface WorkspaceMenuProps {
    activeWorkspaceId: number | null;
    isOpen: boolean;
    currentPathname: string;
    onDashboardClick: () => void;
    onMembersClick: () => void;
    onInviteClick: () => void;
}

export const WorkspaceMenu = ({
    activeWorkspaceId, isOpen, currentPathname,
    onDashboardClick, onMembersClick, onInviteClick,
}: WorkspaceMenuProps) => {
    if (!activeWorkspaceId || !isOpen) return null;

    return (
        // Workspace menu with dashboard, members, invite link and settings
        <div className="mb-1.5">
            <div className="space-y-0.5">
                <NavItem
                    icon={<LineChart size={15} />}
                    label="Dashboard"
                    isActive={currentPathname === `/workspace/${activeWorkspaceId}/dashboard`}
                    onClick={onDashboardClick}
                />
                <NavItem
                    icon={<UsersRound size={15} />}
                    label="Members"
                    isActive={currentPathname === `/workspace/${activeWorkspaceId}/members`}
                    onClick={onMembersClick}
                />
                <NavItem
                    icon={<LinkIcon size={15} />}
                    label="Invite"
                    onClick={onInviteClick}
                />
                <NavItem icon={<Settings size={15} />} label="Settings" />
            </div>
        </div>
    );
};
