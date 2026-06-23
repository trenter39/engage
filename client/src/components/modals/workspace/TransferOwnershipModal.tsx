import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { ArrowRightLeft, X } from 'lucide-react';

interface TransferOwnershipModalProps {
    isOpen: boolean;
    memberName: string;
    workspaceName: string;
    onClose: () => void;
    onConfirm: () => void | Promise<void>;
}

export const TransferOwnershipModal = ({
    isOpen,
    memberName,
    workspaceName,
    onClose,
    onConfirm,
}: TransferOwnershipModalProps) => {
    const [isProcessing, setIsProcessing] = useState(false);
    const [confirmText, setConfirmText] = useState('');

    const handleClose = () => {
        if (isProcessing) return;
        onClose();
    };

    const handleConfirm = async () => {
        setIsProcessing(true);
        try {
            await onConfirm();
            toast.success(`Transfered ownership of ${workspaceName} to ${memberName} successfully`);
            onClose();
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error.response?.data?.error || 'Unable to transfer ownership'
                : 'Unable to transfer ownership';
            toast.error(message);
        } finally {
            setIsProcessing(false);
            setConfirmText('');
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
                        <ArrowRightLeft size={15} />
                        Transfer ownership?
                    </h1>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="text-gray-500 transition hover:cursor-pointer hover:text-gray-700"
                        aria-label="Close modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="px-6 pb-6">
                    <p className="max-w-90 mb-4 text-[15px] text-gray-700">
                        Are you sure you want to transfer ownership of{' '}
                        <span className="font-semibold text-gray-900">{workspaceName}</span> to{' '}
                        <span className="font-semibold text-gray-900">{memberName}</span>?
                    </p>

                    <p className="mb-3 text-sm text-gray-700">
                        To confirm, type the workspace name below.
                    </p>

                    <div className="mb-4">
                        <input
                            type="text"
                            value={confirmText}
                            onChange={(e) => setConfirmText(e.target.value)}
                            className="w-full rounded-lg border border-gray-200 bg-white py-2 px-3 text-base outline-none transition placeholder:text-gray-400 focus:border-gray-400"
                        />
                    </div>

                    <div className="mt-4 flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isProcessing}
                            className="rounded-lg border border-gray-300 bg-white px-6 py-2 text-sm font-medium text-gray-700 transition-colors hover:cursor-pointer hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleConfirm}
                            disabled={isProcessing || confirmText !== workspaceName}
                            className="rounded-lg bg-red-600 px-6 py-2 text-sm font-medium text-white transition-colors hover:cursor-pointer hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isProcessing ? 'Transferring...' : 'Transfer ownership'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
