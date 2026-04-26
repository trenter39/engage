import { ChevronDown, ChevronRight, Plus } from 'lucide-react';
import { type Project } from '../../types/domain';
import { ProjectItem } from './ProjectItem';

interface ProjectsListProps {
    projects: Project[];
    activeProjectId: number | null;
    isLoading: boolean;
    isOpen: boolean;
    onToggle: () => void;
    onProjectSelect: (projectId: number) => void;
    onAddProject: () => void;
    onEditProject: (project: Project) => void;
    onDeleteProject: (project: Project) => void;
}

export const ProjectsList = ({
    projects, activeProjectId, isLoading, isOpen,
    onToggle, onProjectSelect, onAddProject, onEditProject, onDeleteProject,
}: ProjectsListProps) => {
    if (!isOpen && projects.length === 0) return null;

    return (
        <div>
            {/* Projects heading and add button */}
            <div className="flex items-center justify-between px-1 mb-2">
                <button
                    onClick={onToggle}
                    className="flex items-center gap-1.5 text-[#5B5B5B] hover:text-black hover:cursor-pointer transition">
                    <span className="text-sm font-medium">Projects</span>
                    {isOpen ? (
                        <ChevronDown size={15} />
                    ) : (
                        <ChevronRight size={15} />
                    )}
                </button>
                <button
                    onClick={onAddProject}
                    className="text-gray-500 hover:text-black transition p-1 hover:cursor-pointer">
                    <Plus size={15} />
                </button>
            </div>

            {/* Dynamic project list with ProjectItem component */}
            {isOpen && (
                <div className="space-y-0.5">
                    {isLoading ? (
                        <div className="text-sm text-gray-400 px-3 py-2">Loading...</div>
                    ) : projects.length === 0 ? (
                        <div className="text-sm text-gray-400 px-3 py-2">No projects yet</div>
                    ) : (
                        projects.map((project) => (
                            <ProjectItem
                                key={project.id}
                                project={project}
                                isActive={activeProjectId === project.id}
                                onSelect={onProjectSelect}
                                onEdit={onEditProject}
                                onDelete={onDeleteProject}
                            />
                        ))
                    )}
                </div>
            )}
        </div>
    );
};
