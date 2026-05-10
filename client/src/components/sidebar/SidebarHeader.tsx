import { PanelRightClose } from 'lucide-react';
import engageLogo from '../../assets/engage.svg';

interface SidebarHeaderProps {
    isCollapsed: boolean;
    onToggleCollapse: () => void;
}

export const SidebarHeader = ({ isCollapsed, onToggleCollapse }: SidebarHeaderProps) => {
    return (
        <div className={`mt-0.5 mb-3 px-3 py-2.25 border-b border-gray-200 flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
            {!isCollapsed && (
                <div className="flex items-center gap-1">
                    <img src={engageLogo} alt="Engage" className="h-6 w-auto pl-0" />
                    <h1 className='font-semibold'>Engage</h1>
                </div>
            )}
            <button
                type="button"
                className="text-gray-500 hover:text-black rounded-lg transition hover:cursor-pointer p-2"
                onClick={onToggleCollapse}
                aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
                <PanelRightClose size={16} className={isCollapsed ? '' : 'rotate-180'} />
            </button>
        </div>
    );
};
