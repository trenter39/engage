import { useState } from 'react';
import { Hash, MoreHorizontal, Pencil, Trash } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';

import { type Project } from '../../types/domain';

interface ProjectItemProps {
    project: Project;
    isActive: boolean;
    onSelect: (projectId: number) => void;
    onEdit: (project: Project) => void;
    onDelete: (project: Project) => void;
    canManageProjects?: boolean;
}

export const ProjectItem = ({
    project,
    isActive,
    onSelect,
    onEdit,
    onDelete,
    canManageProjects = false,
}: ProjectItemProps) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    // Prevent row selection when toggling the kebab menu
    const handleEdit = () => {
        onEdit(project);
        setIsMenuOpen(false);
    };

    // Trigger delete flow for this project and close menu
    const handleDelete = () => {
        onDelete(project);
        setIsMenuOpen(false);
    };

    return (
        // Project row with active state styling
        <div
            className={`group relative w-full rounded-lg ${isActive ? 'bg-[#f4f4f5] text-black' : 'text-black hover:bg-gray-100'}`}
        >
            {/* Primary action: select and open this project */}
            <button
                onClick={() => onSelect(project.id)}
                className="w-full flex items-center gap-2 px-3 py-2 pr-5 rounded-lg text-sm transition-colors hover:cursor-pointer"
            >
                <Hash size={14} />
                <span className="truncate">{project.name}</span>
            </button>

            {/* Secondary actions toggle (edit/delete) - hidden for non-managers */}
            {canManageProjects && (
                <DropdownMenu.Root open={isMenuOpen} onOpenChange={setIsMenuOpen}>
                    <DropdownMenu.Trigger asChild>
                        <button
                            type="button"
                            onClick={(e) => e.stopPropagation()}
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-500 opacity-0 transition hover:cursor-pointer hover:bg-gray-200 hover:text-black focus:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100"
                            aria-label={`Open menu for ${project.name}`}
                        >
                            <MoreHorizontal size={14} />
                        </button>
                    </DropdownMenu.Trigger>

                    <DropdownMenu.Portal>
                        <DropdownMenu.Content
                            align="start"
                            sideOffset={4}
                            onClick={(e) => e.stopPropagation()}
                            className="z-50 min-w-35 rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
                        >
                            <DropdownMenu.Item
                                onSelect={handleEdit}
                                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-gray-700 outline-none transition-colors hover:cursor-pointer focus:bg-gray-100"
                            >
                                <Pencil size={14} />
                                Rename
                            </DropdownMenu.Item>
                            <DropdownMenu.Item
                                onSelect={handleDelete}
                                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-red-600 outline-none transition-colors hover:cursor-pointer focus:bg-red-50"
                            >
                                <Trash size={14} />
                                Delete
                            </DropdownMenu.Item>
                        </DropdownMenu.Content>
                    </DropdownMenu.Portal>
                </DropdownMenu.Root>
            )}
        </div>
    );
};
