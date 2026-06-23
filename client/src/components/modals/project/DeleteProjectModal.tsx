import { isAxiosError } from 'axios';
import toast from 'react-hot-toast';
import { useState } from 'react';
import { Hash, Trash, X } from 'lucide-react';

export interface DeleteProjectModalProps {
    isOpen: boolean;
    projectName: string;
    onClose: () => void;
    onDelete: () => void | Promise<void>;
}

export const DeleteProjectModal = ({
    isOpen,
    projectName,
    onClose,
    onDelete,
}: DeleteProjectModalProps) => {
    const [isDeleting, setIsDeleting] = useState(false);

    const handleClose = () => {
        if (isDeleting) return;
        onClose();
    };

    const handleDelete = async () => {
        setIsDeleting(true);
        try {
            await onDelete();
            toast.success('Project deleted successfully');
            onClose();
        } catch (error: unknown) {
            let message = 'Unable to delete project';

            if (isAxiosError(error)) {
                if (error.response?.status === 403) {
                    message = 'Insufficient permissions to delete project';
                } else {
                    message = error.response?.data?.error || message;
                }
            }

            toast.error(message);
        } finally {
            setIsDeleting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35">
            <div
                className="w-[90vw] max-w-md rounded-xl bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start justify-between px-6 pt-6 pb-1.5">
                    <h1 className="flex items-center gap-2 text-base font-semibold text-black">
                        <Trash size={15} />
                        Delete project
                    </h1>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="text-gray-500 transition hover:cursor-pointer hover:text-gray-700"
                        aria-label="Close delete project modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="px-6 pb-6">
                    <p className="max-w-87.5 text-[15px] text-gray-700 mb-4">
                        Deleting this project will remove all tasks and related content permanently.
                    </p>

                    <div className="flex items-center overflow-x-auto overflow-y-hidden whitespace-nowrap gap-2">
                        <Hash size={15} />
                        <div className="overflow-x-auto overflow-y-hidden whitespace-nowrap">
                            <span className="inline-block min-w-max font-semibold text-gray-900">
                                {projectName}
                            </span>
                        </div>
                    </div>

                    <div className="mt-4 flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isDeleting}
                            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:cursor-pointer hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleDelete}
                            disabled={isDeleting}
                            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:cursor-pointer hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isDeleting ? 'Deleting project...' : 'Delete'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
