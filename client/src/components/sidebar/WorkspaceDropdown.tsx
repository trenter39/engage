import { ChevronDown, Plus, Check } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';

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
    const handleSelectWorkspace = (id: number) => {
        onSelectWorkspace(id);
        onOpenChange(false);
    };

    const handleAddWorkspace = () => {
        onOpenChange(false);
        onAddWorkspace();
    };

    return (
        <div className="px-3">
            <DropdownMenu.Root open={isOpen} onOpenChange={onOpenChange}>
                <DropdownMenu.Trigger asChild>
                    <button
                        type="button"
                        className="mb-1 w-full rounded-lg bg-[#f4f4f5] px-3 py-2 font-medium text-[#5B5B5B] transition hover:cursor-pointer hover:bg-gray-200 data-[state=open]:bg-gray-200 flex items-center justify-between"
                    >
                        <span className="truncate text-sm">
                            {activeWorkspace?.name || 'Select Workspace'}
                        </span>
                        <ChevronDown size={14} className="text-gray-500" />
                    </button>
                </DropdownMenu.Trigger>

                <DropdownMenu.Portal>
                    <DropdownMenu.Content
                        sideOffset={4}
                        align="start"
                        className="z-50 w-(--radix-dropdown-menu-trigger-width) rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
                    >
                        {workspaces.length > 0 && (
                            <>
                                {workspaces.map((ws) => (
                                    <DropdownMenu.Item
                                        key={ws.id}
                                        onSelect={() => handleSelectWorkspace(ws.id)}
                                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-gray-700 outline-none transition-colors hover:cursor-pointer focus:bg-gray-100"
                                    >
                                        <span className="truncate">{ws.name}</span>
                                        {activeWorkspace?.id === ws.id && (
                                            <Check size={14} className="text-black" />
                                        )}
                                    </DropdownMenu.Item>
                                ))}
                                <DropdownMenu.Separator className="my-1 h-px bg-gray-200" />
                            </>
                        )}
                        <DropdownMenu.Item
                            onSelect={handleAddWorkspace}
                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-black outline-none transition-colors hover:cursor-pointer focus:bg-gray-100"
                        >
                            <Plus size={14} /> Add Workspace
                        </DropdownMenu.Item>
                    </DropdownMenu.Content>
                </DropdownMenu.Portal>
            </DropdownMenu.Root>
        </div>
    );
};
