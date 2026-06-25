import api from '../../../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useEffect, useState, type SubmitEvent } from 'react';
import { Pencil, X } from 'lucide-react';

import type { Project } from '../../../types/domain';

interface RenameProjectModalProps {
    isOpen: boolean;
    onClose: () => void;
    project: Project | null;
    onUpdated: (project: Project) => void;
}

export const RenameProjectModal = ({
    isOpen,
    onClose,
    project,
    onUpdated,
}: RenameProjectModalProps) => {
    // Form state for project fields and submit status
    const [projectName, setProjectName] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Fetch project name
    useEffect(() => {
        if (!isOpen || !project) return;
        setProjectName(project.name);
    }, [isOpen, project]);

    // Submit form and update project via API
    const handleSubmit = async (e: SubmitEvent) => {
        e.preventDefault();
        if (!project) return;

        const trimmedName = projectName.trim();
        if (!trimmedName) {
            return;
        }

        setIsSubmitting(true);
        try {
            const response = await api.put(`/projects/${project.id}`, {
                name: trimmedName,
            });

            const updatedProject = response.data.project;
            onUpdated({ ...project, ...updatedProject, name: updatedProject.name ?? trimmedName });
            toast.success('Project updated');
            onClose();
        } catch (error: unknown) {
            if (isAxiosError(error)) {
                if (error?.response?.status === 403) {
                    toast.error('Insufficient permissions to update project');
                } else {
                    const serverError = error.response?.data?.error;
                    toast.error(serverError || 'Unable to update project');
                }
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    // Close the modal
    const handleClose = () => {
        if (isSubmitting) return;
        onClose();
    };

    if (!isOpen || !project) return null;

    return (
        // Backdrop overlay
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35">
            {/* Modal container; onClick prevent clicks inside the modal from closing it */}
            <div
                className="w-[90vw] max-w-md rounded-xl bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header with title and close button */}
                <div className="flex items-start justify-between px-6 pt-6 pb-1.5">
                    <h1 className="text-base font-semibold text-black flex items-center gap-2">
                        <Pencil size={15} />
                        Rename project
                    </h1>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition"
                        aria-label="Close edit project modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="px-6 pb-6">
                    <p className="max-w-87.5 text-[15px] text-gray-700 mb-4">
                        Edit the name of your existing project.
                    </p>
                    {/* Required project name */}
                    <input
                        type="text"
                        placeholder="Project name"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:border-gray-400 placeholder:text-gray-400 text-base"
                        value={projectName}
                        onChange={(e) => setProjectName(e.target.value)}
                        autoFocus
                        required
                    />

                    {/* Edit project button */}
                    <div className="mt-4 flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="rounded-lg border border-gray-300 py-2 px-6 bg-white text-sm font-medium text-gray-700 transition-colors hover:cursor-pointer hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting || !projectName.trim()}
                            className="bg-black text-white py-2 px-6 rounded-lg text-sm font-medium hover:opacity-80 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {isSubmitting ? 'Renaming...' : 'Rename'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
