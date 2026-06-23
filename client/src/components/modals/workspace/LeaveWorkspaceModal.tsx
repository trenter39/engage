import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { DoorOpen, X } from 'lucide-react';

interface LeaveWorkspaceModalProps {
    isOpen: boolean;
    workspaceName: string;
    onClose: () => void;
    onConfirm: () => Promise<void>;
}

export const LeaveWorkspaceModal = ({
    isOpen,
    workspaceName,
    onClose,
    onConfirm,
}: LeaveWorkspaceModalProps) => {
    const [isLeaving, setIsLeaving] = useState(false);

    const handleClose = () => {
        if (isLeaving) return;
        onClose();
    };

    const handleLeave = async () => {
        setIsLeaving(true);
        try {
            await onConfirm();
            toast.success(`You left ${workspaceName} successfully`);
            onClose();
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error?.response?.data?.error || 'Failed to leave workspace'
                : 'Failed to leave workspace';
            toast.error(message);
        } finally {
            setIsLeaving(false);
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
                    <h1 className="text-base font-semibold text-black flex items-center gap-2">
                        <DoorOpen size={15} />
                        Leave workspace
                    </h1>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="text-gray-500 transition hover:cursor-pointer hover:text-gray-700"
                        aria-label="Close leave workspace modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="px-6 pb-6">
                    <p className="max-w-87.5 mb-4 text-[15px] text-gray-700">
                        You will lose access to{' '}
                        <span className="font-semibold">{workspaceName}</span>.
                    </p>

                    <div className="mt-4 flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isLeaving}
                            className="rounded-lg border border-gray-300 bg-white px-6 py-2 text-sm font-medium text-gray-700 transition-colors hover:cursor-pointer hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleLeave}
                            disabled={isLeaving}
                            className="rounded-lg bg-red-600 px-6 py-2 text-sm font-medium text-white transition-colors hover:cursor-pointer hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isLeaving ? 'Leaving workspace...' : 'Leave workspace'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
