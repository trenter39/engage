import api from '../../../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useState, type SubmitEvent } from 'react';
import { X, Briefcase } from 'lucide-react';

import type { Workspace } from '../../../types/domain';

interface CreateWorkspaceModalProps {
    isOpen: boolean;
    onClose: () => void;
    onCreated: (workspace: Workspace) => void;
}

export const CreateWorkspaceModal = ({ isOpen, onClose, onCreated }: CreateWorkspaceModalProps) => {
    // Form state for workspace fields and submit status
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Submit form and create a workspace via API
    const handleSubmit = async (e: SubmitEvent) => {
        e.preventDefault();
        if (!name.trim()) return;

        setIsSubmitting(true);
        try {
            const response = await api.post('/workspaces', {
                name,
                description: description.trim() || null,
            });

            onCreated({
                ...response.data.workspace,
                membersCount: 1,
                projectsCount: 0,
            });
            toast.success('Workspace created successfully');
            resetAndClose();
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error.response?.data?.error || 'Unable to create workspace'
                : 'Unable to create workspace';
            toast.error(message);
        } finally {
            setIsSubmitting(false);
        }
    };

    // Reset form fields and close the modal
    const resetAndClose = () => {
        setName('');
        setDescription('');
        onClose();
    };

    if (!isOpen) return null;

    return (
        // Backdrop overlay
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35">
            {/* Modal container; prevent clicks inside the modal from closing it */}
            <div
                className="w-[90vw] max-w-md rounded-xl bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header with title and close button */}
                <div className="flex items-start justify-between px-6 pt-6 pb-1.5">
                    <h1 className="text-base font-semibold text-black flex items-center gap-2">
                        <Briefcase size={15} />
                        New workspace
                    </h1>
                    <button
                        type="button"
                        onClick={resetAndClose}
                        className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition"
                        aria-label="Close workspace modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="px-6 pb-6">
                    {/* Helper text explaining what details are needed to create a workspace. */}
                    <p className="max-w-87.5 text-[15px] text-gray-700 mb-4">
                        Set up a new workspace for team or personal work.
                    </p>

                    <div className="space-y-3">
                        {/* Required workspace title */}
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Workspace name"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:border-gray-400 text-base"
                            required
                            autoFocus
                        />

                        {/* Optional workspace description */}
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Workspace description"
                            className="w-full min-h-28 px-3 py-2 border border-gray-300 rounded-lg outline-none resize-none focus:border-gray-400 text-base"
                        />
                    </div>

                    {/* Primary submit action */}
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
                            disabled={isSubmitting}
                            className="bg-black text-white py-2 px-6 rounded-lg text-sm font-medium hover:opacity-80 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {isSubmitting ? 'Creating workspace...' : 'Create workspace'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
