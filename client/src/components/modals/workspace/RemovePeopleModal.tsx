import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { UserRoundX, X } from 'lucide-react';

interface RemoveMemberModalProps {
    isOpen: boolean;
    memberName: string;
    workspaceName: string;
    onClose: () => void;
    onConfirm: () => void | Promise<void>;
}

export const RemoveMemberModal = ({
    isOpen,
    memberName,
    workspaceName,
    onClose,
    onConfirm,
}: RemoveMemberModalProps) => {
    const [isRemoving, setIsRemoving] = useState(false);

    const handleClose = () => {
        if (isRemoving) return;
        onClose();
    };

    const handleRemove = async () => {
        setIsRemoving(true);
        try {
            await onConfirm();
            toast.success(`Successfully removed ${memberName} from ${workspaceName}`);
            onClose();
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error.response?.data?.error || 'Unable to remove member'
                : 'Unable to remove member';
            toast.error(message);
        } finally {
            setIsRemoving(false);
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
                        <UserRoundX size={15} />
                        Remove member
                    </h1>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="text-gray-500 transition hover:cursor-pointer hover:text-gray-700"
                        aria-label="Close remove member modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="px-6 pb-6">
                    <p className="max-w-87.5 text-[15px] text-gray-700 mb-4">
                        <span className="font-semibold text-gray-900">{memberName}</span> will be
                        removed from{' '}
                        <span className="font-semibold text-gray-900">{workspaceName}</span>.
                    </p>

                    <div className="mt-3 flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isRemoving}
                            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:cursor-pointer hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleRemove}
                            disabled={isRemoving}
                            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:cursor-pointer hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isRemoving ? 'Removing member...' : 'Remove'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
