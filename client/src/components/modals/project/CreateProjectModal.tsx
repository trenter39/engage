import api from '../../../api/axios';
import toast from 'react-hot-toast';
import { useState, type SubmitEvent } from 'react';
import { Hash, X } from 'lucide-react';
import { type CreateProjectModalProps } from '../../types';

export const CreateProjectModal = ({ isOpen, onClose, workspaceId, onCreated }: CreateProjectModalProps) => {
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
            toast.success('Project created');
            resetAndClose();
        } catch (error) {
            toast.error('Unable to create project');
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
        // Backdrop overlay, clicking it closes the modal
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35"
            onClick={resetAndClose}>
            {/* Modal container; onClick prevent clicks inside the modal from closing it */}
            <div
                className="w-full max-w-125 rounded-xl bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}>
                {/* Header with title and close button */}
                <div className="flex items-start justify-between px-6 pt-6 pb-1.5">
                    <h1 className="text-[16px] font-semibold text-black flex items-center gap-1.5">
                        <Hash size={15} />
                        New project
                    </h1>
                    <button
                        type="button"
                        onClick={resetAndClose}
                        className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition"
                        aria-label="Close project modal">
                        <X size={17} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="px-6 pb-6">
                    {/* Helper text explaining why a project name is needed. */}
                    <p className="max-w-87.5 text-[16px] text-[#5B5B5B] mb-5">
                        To start creating tasks in the project, please provide a project name.
                    </p>

                    {/* Required project name */}
                    <input
                        type="text"
                        placeholder="Project name"
                        className="w-full h-11 px-4 border border-gray-200 rounded-lg outline-none focus:border-gray-400 placeholder:text-gray-400"
                        value={projectName}
                        onChange={(e) => setProjectName(e.target.value)}
                        autoFocus
                        required
                    />

                    {/* Create project button */}
                    <div className="mt-6 flex justify-end">
                        <button
                            type="submit"
                            disabled={isSubmitting || !projectName.trim() || !workspaceId}
                            className="w-full bg-black text-white py-3.5 rounded-lg font-medium hover:opacity-90 hover:cursor-pointer transition-colors">
                            {isSubmitting ? 'Creating project...' : 'Create project'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};