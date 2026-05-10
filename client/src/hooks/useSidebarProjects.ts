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
            const response = await api.get(`workspaces/${id}/projects`);
            setProjects(response.data);
        } catch (error) {
            toast.error('Unable to fetch projects');
        } finally {
            setIsLoadingProjects(false);
        }
    }, []);

    const handleDeleteProject = async (project: Project) => {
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
            // Show clearer message when authorization fails
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const err = error as any;
            if (err?.response?.status === 403) {
                toast.error('Insufficient permissions to delete project');
            } else {
                toast.error('Unable to delete project');
            }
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
