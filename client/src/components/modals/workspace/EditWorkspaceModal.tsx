import api from '../../../api/axios';
import toast from 'react-hot-toast';
import { useEffect, useState, type SubmitEvent } from 'react';
import { X, Pencil } from 'lucide-react';
import { type EditWorkspaceModalProps } from '../../types';

export const EditWorkspaceModal = ({ isOpen, workspace, onClose, onUpdated }: EditWorkspaceModalProps) => {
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
        } catch (error) {
            toast.error('Failed to update workspace');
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
        // Backdrop overlay, clicking it closes the modal
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35"
            onClick={handleClose}>
            {/* Modal container; prevent clicks inside the modal from closing it */}
            <div
                className="w-full max-w-125 rounded-xl bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}>
                {/* Header with title and close button */}
                <div className="flex items-start justify-between px-6 pt-6 pb-1.5">
                    <h1 className="text-[16px] font-semibold text-black flex items-center gap-1.5">
                        <Pencil size={15} />
                        Edit workspace
                    </h1>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition"
                        aria-label="Close edit workspace modal">
                        <X size={17} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="px-6 pb-6">
                    {/* Helper text */}
                    <p className="max-w-87.5 text-[16px] text-[#5B5B5B] mb-5">
                        Update workspace details
                    </p>

                    <div className="space-y-3">
                        {/* Required workspace title */}
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Workspace Name"
                            className="w-full h-11 px-4 border border-gray-300 rounded-lg outline-none focus:border-gray-400"
                            required
                            autoFocus
                        />

                        {/* Optional workspace description */}
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Workspace Description"
                            className="w-full min-h-28 px-4 py-3 border border-gray-300 rounded-lg outline-none resize-none focus:border-gray-400"
                        />
                    </div>

                    {/* Primary submit action */}
                    <div className="mt-6 flex justify-end">
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full bg-black text-white py-3.5 rounded-lg font-medium hover:opacity-90 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                            {isSubmitting ? 'Saving changes...' : 'Save changes'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
