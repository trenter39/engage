import api from '../api/axios';
import toast from 'react-hot-toast';
import { useState, useCallback } from 'react';
import { type Project } from '../types/domain';
import { PROJECTS_UPDATED_EVENT } from '../constants/events';

export const useSidebarProjects = () => {
    const [projects, setProjects] = useState<Project[]>([]);
    const [isLoadingProjects, setIsLoadingProjects] = useState(false);

    const fetchProjects = useCallback(async (id: number) => {
        setIsLoadingProjects(true);
        try {
            const response = await api.get(`/projects/workspace/${id}`);
            setProjects(response.data);
        } catch (error) {
            toast.error('Unable to fetch projects');
        } finally {
            setIsLoadingProjects(false);
        }
    }, []);

    const handleDeleteProject = async (project: Project) => {
        const isConfirmed = window.confirm(`Delete "${project.name}" project?`);
        if (!isConfirmed) return;

        try {
            await api.delete(`/projects/${project.id}`);
            setProjects((prev) => prev.filter((p) => p.id !== project.id));

            window.dispatchEvent(
                new CustomEvent(PROJECTS_UPDATED_EVENT, {
                    detail: { workspaceId: project.workspaceId },
                })
            );

            toast.success('Project deleted');
        } catch (error) {
            toast.error('Unable to delete project');
        }
    };

    return {
        projects,
        isLoadingProjects,
        fetchProjects,
        handleDeleteProject,
        setProjects,
    };
};
