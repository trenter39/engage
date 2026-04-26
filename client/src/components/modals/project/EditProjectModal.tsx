import api from '../../../api/axios';
import toast from 'react-hot-toast';
import { useEffect, useState, type SubmitEvent } from 'react';
import { Pencil, X } from 'lucide-react';
import { type EditProjectModalProps } from '../../types';

export const EditProjectModal = ({ isOpen, onClose, project, onUpdated }: EditProjectModalProps) => {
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
                name: trimmedName
            });

            const updatedProject = response.data.project;
            onUpdated({ ...project, ...updatedProject, name: updatedProject.name ?? trimmedName });
            toast.success('Project updated');
            onClose();
        } catch (error) {
            toast.error('Unable to update project');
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
        // Backdrop overlay, clicking it closes the modal
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35"
            onClick={handleClose}>
            {/* Modal container; onClick prevent clicks inside the modal from closing it */}
            <div
                className="w-full max-w-125 rounded-xl bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}>
                {/* Header with title and close button */}
                <div className="flex items-start justify-between px-6 pt-6 pb-1.5">
                    <h1 className="text-[16px] font-semibold text-black flex items-center gap-1.5">
                        <Pencil size={15} />
                        Edit project
                    </h1>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition"
                        aria-label="Close edit project modal">
                        <X size={17} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="px-6 pb-6">
                    {/* Helper text explaining why a project name is needed. */}
                    <p className="max-w-87.5 text-[16px] text-[#5B5B5B] mb-5">
                        Update your project name and save changes.
                    </p>

                    {/* Required project name */}
                    <input
                        type="text"
                        placeholder="Project Name"
                        className="w-full h-11 px-4 border border-gray-200 rounded-lg outline-none focus:border-gray-400 placeholder:text-gray-400"
                        value={projectName}
                        onChange={(e) => setProjectName(e.target.value)}
                        autoFocus
                        required
                    />

                    {/* Edit project button */}
                    <div className="mt-6 flex justify-end">
                        <button
                            type="submit"
                            disabled={isSubmitting || !projectName.trim()}
                            className="w-full bg-black text-white py-3.5 rounded-lg font-medium hover:opacity-90 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                            {isSubmitting ? 'Saving changes...' : 'Save changes'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
