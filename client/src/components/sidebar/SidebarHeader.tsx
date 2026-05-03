import { PanelRightClose } from 'lucide-react';
import engageLogo from '../../assets/engage.svg';

interface SidebarHeaderProps {
    isCollapsed: boolean;
    onToggleCollapse: () => void;
}

export const SidebarHeader = ({ isCollapsed, onToggleCollapse }: SidebarHeaderProps) => {
    return (
        // Logo with a collapse toggler
        <div className={`mb-3 px-1 flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
            {!isCollapsed && (
                <div className="flex items-center gap-1">
                    <img src={engageLogo} alt="Engage" className="h-6 w-auto pl-0" />
                    <h1 className='font-bold'>Engage</h1>
                </div>
            )}
            <button
                type="button"
                className="text-gray-500 hover:text-black rounded-lg transition hover:cursor-pointer mt-0.5 p-1"
                onClick={onToggleCollapse}
                aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
                <PanelRightClose size={15} className={isCollapsed ? '' : 'rotate-180'} />
            </button>
        </div>
    );
};
