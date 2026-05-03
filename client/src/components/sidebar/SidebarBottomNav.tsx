import { Bell, MessageCircle, UserRound } from 'lucide-react';
import { NavItem } from './NavItem';

interface SidebarBottomNavProps {
    currentPathname: string;
    onAccountClick: () => void;
}

export const SidebarBottomNav = ({ currentPathname, onAccountClick }: SidebarBottomNavProps) => {
    return (
        // Three bottom navigation items
        <div className="mt-auto pt-4 space-y-0.5">
            <NavItem icon={<Bell size={14} />} label="Notifications" />
            <NavItem icon={<MessageCircle size={14} />} label="Messages" />
            <NavItem
                icon={<UserRound size={14} />}
                label="Account"
                isActive={currentPathname === '/account'}
                onClick={onAccountClick}
            />
        </div>
    );
};
