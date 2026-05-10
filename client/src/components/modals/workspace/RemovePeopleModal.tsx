import { useState } from 'react';
import { Trash, X } from 'lucide-react';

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
            const result = onConfirm();
            if (result && typeof (result as any).then === 'function') {
                await (result as unknown as Promise<void>);
            }
            onClose();
        } finally {
            setIsRemoving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35">
            <div
                className="w-[90vw] max-w-md rounded-xl bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}>
                <div className="flex items-start justify-between px-6 pt-6 pb-1.5">
                    <h1 className="flex items-center gap-2 text-base font-semibold text-black">
                        <Trash size={15} />
                        Remove member?
                    </h1>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="text-gray-500 transition hover:cursor-pointer hover:text-gray-700"
                        aria-label="Close remove member modal">
                        <X size={20} />
                    </button>
                </div>

                <div className="px-6 pb-6">
                    <p className="mb-4 text-[15px] text-gray-700">
                        <span className="font-semibold text-gray-900">{memberName}</span> will be removed from <span className="font-semibold text-gray-900">{workspaceName}</span>.
                    </p>

                    <div className="mb-4 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
                        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">
                            Member name
                        </p>
                        <div className="overflow-x-auto overflow-y-hidden whitespace-nowrap">
                            <span className="inline-block min-w-max font-semibold text-gray-900">
                                {memberName}
                            </span>
                        </div>
                    </div>

                    <div className="mt-3 flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isRemoving}
                            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:cursor-pointer hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50">
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleRemove}
                            disabled={isRemoving}
                            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:cursor-pointer hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
                            {isRemoving ? 'Removing member...' : 'Remove'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};