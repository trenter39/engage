import api from '../../../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useState, type SubmitEvent } from 'react';
import { Hash, X } from 'lucide-react';

import type { Project } from '../../../types/domain';

interface CreateProjectModalProps {
    isOpen: boolean;
    onClose: () => void;
    workspaceId: number | null;
    onCreated: (project: Project & { createdAt: string }) => void;
}

export const CreateProjectModal = ({
    isOpen,
    onClose,
    workspaceId,
    onCreated,
}: CreateProjectModalProps) => {
    // Form state for project fields and submit status
    const [projectName, setProjectName] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Submit form and create a project via API
    const handleSubmit = async (e: SubmitEvent) => {
        e.preventDefault();

        const trimmedName = projectName.trim();
        if (!workspaceId || !trimmedName) {
            return;
        }

        setIsSubmitting(true);
        try {
            const response = await api.post('/projects', {
                name: trimmedName,
                workspaceId,
            });

            onCreated(response.data.project);
            toast.success(`Project ${trimmedName} created successfully`);
            resetAndClose();
        } catch (error: unknown) {
            if (isAxiosError(error)) {
                if (error?.response?.status === 403) {
                    toast.error('Insufficient permissions to create project');
                } else {
                    const serverError = error.response?.data?.error;
                    toast.error(serverError || 'Unable to create project');
                }
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    // Reset form fields and close the modal
    const resetAndClose = () => {
        setProjectName('');
        onClose();
    };

    if (!isOpen) return null;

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
                        <Hash size={15} />
                        New project
                    </h1>
                    <button
                        type="button"
                        onClick={resetAndClose}
                        className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition"
                        aria-label="Close project modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="px-6 pb-6">
                    {/* Helper text explaining why a project name is needed. */}
                    <p className="max-w-87.5 text-[15px] text-gray-700 mb-4">
                        Create and manage your work in a new project.
                    </p>

                    {/* Required project name */}
                    <input
                        type="text"
                        placeholder="Project name"
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-gray-400 placeholder:text-gray-400 text-base"
                        value={projectName}
                        onChange={(e) => setProjectName(e.target.value)}
                        autoFocus
                        required
                    />

                    {/* Create project button */}
                    <div className="mt-4 flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={resetAndClose}
                            className="rounded-lg border border-gray-300 py-2 px-6 bg-white text-sm font-medium text-gray-700 transition-colors hover:cursor-pointer hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting || !projectName.trim() || !workspaceId}
                            className="bg-black text-white py-2 px-6 rounded-lg text-sm font-medium hover:opacity-80 hover:cursor-pointer transition-colors"
                        >
                            {isSubmitting ? 'Creating project...' : 'Create project'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
