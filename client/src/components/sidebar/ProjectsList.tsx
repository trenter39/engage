import { ProjectItem } from './ProjectItem';

import { type Project } from '../../types/domain';

interface ProjectsListProps {
    projects: Project[];
    activeProjectId: number | null;
    isLoading: boolean;
    onProjectSelect: (projectId: number) => void;
    onEditProject: (project: Project) => void;
    onDeleteProject: (project: Project) => void;
    canManageProjects?: boolean;
}

export const ProjectsList = ({
    projects,
    activeProjectId,
    isLoading,
    onProjectSelect,
    onEditProject,
    onDeleteProject,
    canManageProjects = false,
}: ProjectsListProps) => {
    const sortedProjects = [...projects].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    );
    return (
        <div className="space-y-0.5 px-3">
            {isLoading ? (
                <div className="text-sm text-gray-400 px-3 py-2">Loading...</div>
            ) : projects.length === 0 ? (
                <div className="text-sm text-gray-400 px-1 py-2">No projects yet</div>
            ) : (
                sortedProjects.map((project) => (
                    <ProjectItem
                        key={project.id}
                        project={project}
                        isActive={activeProjectId === project.id}
                        onSelect={onProjectSelect}
                        onEdit={onEditProject}
                        onDelete={onDeleteProject}
                        canManageProjects={canManageProjects}
                    />
                ))
            )}
        </div>
    );
};
