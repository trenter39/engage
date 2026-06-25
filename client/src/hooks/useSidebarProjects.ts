import api from '../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useState, useCallback } from 'react';

import { PROJECTS_UPDATED_EVENT } from '../constants/events';

import { type Project } from '../types/domain';

export const useSidebarProjects = () => {
    const [projects, setProjects] = useState<Project[]>([]);
    const [isLoadingProjects, setIsLoadingProjects] = useState(false);

    const fetchProjects = useCallback(async (id: number) => {
        setIsLoadingProjects(true);
        try {
            const response = await api.get(`workspaces/${id}/projects`);
            setProjects(response.data);
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error?.response?.data?.error || 'Failed to load projects'
                : 'Failed to load projects';
            toast.error(message);
        } finally {
            setIsLoadingProjects(false);
        }
    }, []);

    const handleDeleteProject = async (project: Project) => {
        await api.delete(`/projects/${project.id}`);
        setProjects((prev) => prev.filter((p) => p.id !== project.id));
        window.dispatchEvent(
            new CustomEvent(PROJECTS_UPDATED_EVENT, {
                detail: { workspaceId: project.workspaceId },
            })
        );
    };

    return {
        projects,
        isLoadingProjects,
        fetchProjects,
        handleDeleteProject,
        setProjects,
    };
};
