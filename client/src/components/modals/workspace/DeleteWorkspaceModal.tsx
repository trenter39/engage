import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useState, type SubmitEvent } from 'react';
import { Trash, X } from 'lucide-react';

interface DeleteWorkspaceModalProps {
    isOpen: boolean;
    workspaceName: string;
    onClose: () => void;
    onConfirm: () => Promise<void>;
}

export const DeleteWorkspaceModal = ({
    isOpen,
    workspaceName,
    onClose,
    onConfirm,
}: DeleteWorkspaceModalProps) => {
    const [confirmationText, setConfirmationText] = useState('');
    const [isDeleting, setIsDeleting] = useState(false);

    const resetAndClose = () => {
        if (isDeleting) return;
        setConfirmationText('');
        onClose();
    };

    const handleSubmit = async (e: SubmitEvent) => {
        e.preventDefault();

        if (confirmationText.trim() !== 'Delete') {
            return;
        }

        setIsDeleting(true);
        try {
            await onConfirm();
            setConfirmationText('');
            resetAndClose();
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error.response?.data?.error || 'Failed to delete workspace'
                : 'Failed to delete workspace';
            toast.error(message);
        } finally {
            setIsDeleting(false);
        }
    };

    const isConfirmButtonEnabled = confirmationText === 'Delete' && !isDeleting;

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35">
            <div
                className="w-[90vw] max-w-md rounded-xl bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start justify-between px-6 pt-6 pb-1.5">
                    <h1 className="text-base font-semibold text-black flex items-center gap-2">
                        <Trash size={15} />
                        Delete workspace
                    </h1>
                    <button
                        type="button"
                        onClick={resetAndClose}
                        className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition"
                        aria-label="Close delete workspace modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="px-6 pb-6">
                    <div className="overflow-x-auto">
                        <p className="max-w-90 text-[15px] mb-4">
                            Everything in{' '}
                            <span className="font-semibold truncate">{workspaceName}</span> will be
                            permanently deleted.
                        </p>

                        <p className="mb-3 text-sm text-gray-700">
                            Enter <span className="font-semibold text-gray-900">Delete</span> to
                            confirm.
                        </p>
                    </div>

                    <input
                        type="text"
                        value={confirmationText}
                        onChange={(e) => setConfirmationText(e.target.value)}
                        className="w-full py-2 px-3 text-base border border-gray-300 rounded-lg outline-none focus:border-gray-400"
                        required
                        autoFocus
                    />

                    <div className="mt-4 flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={resetAndClose}
                            disabled={isDeleting}
                            className="rounded-lg border border-gray-300 py-2 px-6 bg-white text-sm font-medium text-gray-700 transition-colors hover:cursor-pointer hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={!isConfirmButtonEnabled}
                            className="bg-red-600 text-white py-2 px-6 rounded-lg text-sm font-medium hover:opacity-90 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {isDeleting ? 'Deleting workspace...' : 'Delete workspace'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
