import { PanelRightClose, RefreshCcwDot } from 'lucide-react';

interface SidebarHeaderProps {
    isCollapsed: boolean;
    onToggleCollapse: () => void;
}

export const SidebarHeader = ({ isCollapsed, onToggleCollapse }: SidebarHeaderProps) => {
    return (
        <div
            className={`mt-0.5 mb-3 px-3 py-2.25 border-b border-gray-200 flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'}`}
        >
            {!isCollapsed && (
                <div className="flex items-center gap-2 pl-1.5">
                    <RefreshCcwDot size={16} />
                    <h1 className="font-medium text-black">Engage</h1>
                </div>
            )}
            <button
                type="button"
                className="text-gray-500 hover:text-black rounded-lg transition hover:cursor-pointer p-2"
                onClick={onToggleCollapse}
                aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
                <PanelRightClose size={16} className={isCollapsed ? '' : 'rotate-180'} />
            </button>
        </div>
    );
};
