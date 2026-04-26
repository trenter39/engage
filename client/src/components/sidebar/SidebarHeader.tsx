import { PanelRightClose } from 'lucide-react';
import engageLogo from '../../assets/engage.svg';

interface SidebarHeaderProps {
    isCollapsed: boolean;
    onToggleCollapse: () => void;
}

export const SidebarHeader = ({ isCollapsed, onToggleCollapse }: SidebarHeaderProps) => {
    return (
        // Logo with a collapse toggler
        <div className={`mb-4 px-1 flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
            {!isCollapsed && <img src={engageLogo} alt="Engage" className="h-5 w-auto pl-1" />}
            <button
                type="button"
                className="text-gray-500 hover:text-black transition p-1 hover:cursor-pointer"
                onClick={onToggleCollapse}
                aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
                <PanelRightClose size={17} className={isCollapsed ? '' : 'rotate-180'} />
            </button>
        </div>
    );
};
