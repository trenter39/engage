import { ChevronDown, Plus, Check } from 'lucide-react';
import { useRef, useEffect } from 'react';
import { type WorkspaceOption } from '../../types/domain';

interface WorkspaceDropdownProps {
    workspaces: WorkspaceOption[];
    activeWorkspace: WorkspaceOption | undefined;
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    onSelectWorkspace: (id: number) => void;
    onAddWorkspace: () => void;
}

export const WorkspaceDropdown = ({
    workspaces,
    activeWorkspace,
    isOpen,
    onOpenChange,
    onSelectWorkspace,
    onAddWorkspace,
}: WorkspaceDropdownProps) => {
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                onOpenChange(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen, onOpenChange]);

    const handleSelectWorkspace = (id: number) => {
        onSelectWorkspace(id);
        onOpenChange(false);
    };

    const handleAddWorkspace = () => {
        onOpenChange(false);
        onAddWorkspace();
    };

    return (
        <div className="relative mb-3 px-1" ref={dropdownRef}>
            <button
                onClick={() => onOpenChange(!isOpen)}
                className="w-full bg-[#f4f4f5] text-[#5B5B5B] font-medium py-2 px-3 rounded-lg flex items-center justify-between hover:bg-gray-200 hover:cursor-pointer transition">
                <span className="truncate text-sm">{activeWorkspace?.name || 'Select Workspace'}</span>
                <ChevronDown size={15} className="text-gray-500" />
            </button>

            {isOpen && (
                <div className="absolute top-full left-0 mt-1 w-full bg-white border border-gray-200 rounded-lg p-1 shadow-lg z-50">
                    {workspaces.length > 0 && (
                        <>
                            {workspaces.map((ws) => (
                                <button
                                    key={ws.id}
                                    onClick={() => handleSelectWorkspace(ws.id)}
                                    className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:cursor-pointer hover:rounded-lg flex items-center justify-between">
                                    <span className="truncate">{ws.name}</span>
                                    {activeWorkspace?.id === ws.id && <Check size={15} className="text-black" />}
                                </button>
                            ))}
                            <div className="h-px bg-gray-200 mt-1 mb-1"></div>
                        </>
                    )}
                    <button
                        onClick={handleAddWorkspace}
                        className="w-full text-left px-3 py-2 text-sm text-black hover:bg-gray-100 hover:cursor-pointer hover:rounded-lg flex items-center gap-2">
                        <Plus size={15} /> Add Workspace
                    </button>
                </div>
            )}
        </div>
    );
};
