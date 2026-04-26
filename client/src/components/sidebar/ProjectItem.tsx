import { useState, useRef, useEffect } from 'react';
import { Hash, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { type Project } from '../../types/domain';

interface ProjectItemProps {
    project: Project;
    isActive: boolean;
    onSelect: (projectId: number) => void;
    onEdit: (project: Project) => void;
    onDelete: (project: Project) => void;
}

export const ProjectItem = ({ project, isActive, onSelect, onEdit, onDelete }: ProjectItemProps) => {
    // Local state and ref for the per-project action menu
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const projectMenuRef = useRef<HTMLDivElement>(null);

    // Close the menu when clicking outside of it
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (projectMenuRef.current && !projectMenuRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };

        if (isMenuOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isMenuOpen]);

    // Prevent row selection when toggling the kebab menu
    const handleToggleMenu = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsMenuOpen((prev) => !prev);
    };

    // Trigger edit flow for this project and close menu
    const handleEdit = (e: React.MouseEvent) => {
        e.stopPropagation();
        onEdit(project);
        setIsMenuOpen(false);
    };

    // Trigger delete flow for this project and close menu
    const handleDelete = (e: React.MouseEvent) => {
        e.stopPropagation();
        onDelete(project);
        setIsMenuOpen(false);
    };

    return (
        // Project row with active state styling
        <div
            className={`group relative w-full rounded-lg ${isActive ? 'bg-[#f4f4f5] text-black' : 'text-black hover:bg-gray-100'}`}>
            {/* Primary action: select and open this project */}
            <button
                onClick={() => onSelect(project.id)}
                className="w-full flex items-center gap-3 px-3 py-2 pr-10 rounded-lg text-sm transition-colors hover:cursor-pointer">
                <Hash size={15} />
                <span className="truncate">{project.name}</span>
            </button>

            {/* Secondary actions toggle (edit/delete) */}
            <button
                onClick={handleToggleMenu}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-500 hover:text-black hover:bg-gray-200 opacity-0 group-hover:opacity-100 focus:opacity-100 transition hover:cursor-pointer"
                aria-label={`Open menu for ${project.name}`}>
                <MoreHorizontal size={15} />
            </button>

            {isMenuOpen && (
                // Context menu for project management actions
                <div
                    ref={projectMenuRef}
                    className="absolute right-2 top-9 z-50 min-w-30 rounded-lg border border-gray-200 bg-white p-1 shadow-lg">
                    <button
                        onClick={handleEdit}
                        className="w-full rounded-md px-2 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2 hover:cursor-pointer">
                        <Pencil size={14} />
                        Edit
                    </button>
                    <button
                        onClick={handleDelete}
                        className="w-full rounded-md px-2 py-1.5 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 hover:cursor-pointer">
                        <Trash2 size={14} />
                        Delete
                    </button>
                </div>
            )}
        </div>
    );
};
