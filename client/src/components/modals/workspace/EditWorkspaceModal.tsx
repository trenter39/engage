import api from '../../../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useEffect, useState, type SubmitEvent } from 'react';
import { X, Pencil } from 'lucide-react';
import type { Workspace } from '../../../types/domain';

interface EditWorkspaceModalProps {
    isOpen: boolean;
    workspace: Workspace | null;
    onClose: () => void;
    onUpdated: (workspace: Workspace) => void;
}

export const EditWorkspaceModal = ({
    isOpen,
    workspace,
    onClose,
    onUpdated,
}: EditWorkspaceModalProps) => {
    // Form state for workspace fields and submit status
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Fetch workspace info
    useEffect(() => {
        if (!workspace) return;
        setName(workspace.name);
        setDescription(workspace.description ?? '');
    }, [workspace]);

    // Submit form and edit a workspace via API
    const handleSubmit = async (e: SubmitEvent) => {
        e.preventDefault();
        if (!workspace || !name.trim()) return;

        setIsSubmitting(true);
        try {
            const response = await api.put(`/workspaces/${workspace.id}`, {
                name: name.trim(),
                description: description.trim() || null,
            });

            onUpdated(response.data.workspace);
            toast.success('Workspace updated successfully');
            onClose();
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error?.response?.data?.error || 'Failed to update workspace'
                : 'Failed to update workspace';
            toast.error(message);
        } finally {
            setIsSubmitting(false);
        }
    };

    // Close the modal
    const handleClose = () => {
        if (isSubmitting) return;
        onClose();
    };

    if (!isOpen || !workspace) return null;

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
                        <Pencil size={15} />
                        Edit workspace
                    </h1>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition"
                        aria-label="Close edit workspace modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="px-6 pb-6">
                    {/* Helper text */}
                    <p className="max-w-87.5 text-[15px] text-gray-700 mb-4">
                        Edit workspace info to keep things organized.
                    </p>

                    <div className="space-y-3">
                        {/* Required workspace title */}
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Workspace name"
                            className="w-full px-3 py-2 text-base border border-gray-300 rounded-lg outline-none focus:border-gray-400"
                            required
                            autoFocus
                        />

                        {/* Optional workspace description */}
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Workspace description"
                            className="w-full min-h-28 px-3 py-2 text-base border border-gray-300 rounded-lg outline-none resize-none focus:border-gray-400"
                        />
                    </div>

                    {/* Primary submit action */}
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
                            disabled={isSubmitting}
                            className="bg-black text-white py-2 px-6 rounded-lg text-sm font-medium hover:opacity-80 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {isSubmitting ? 'Saving changes...' : 'Save changes'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
