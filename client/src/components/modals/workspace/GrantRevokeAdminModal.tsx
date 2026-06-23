import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { Shield, ShieldOff, X } from 'lucide-react';

interface GrantRevokeAdminModalProps {
    isOpen: boolean;
    memberName: string;
    workspaceName: string;
    action: 'grant' | 'revoke';
    onClose: () => void;
    onConfirm: () => void | Promise<void>;
}

export const GrantRevokeAdminModal = ({
    isOpen,
    memberName,
    workspaceName,
    action,
    onClose,
    onConfirm,
}: GrantRevokeAdminModalProps) => {
    const [isProcessing, setIsProcessing] = useState(false);
    const [confirmText, setConfirmText] = useState('');

    const isGrant = action === 'grant';

    const handleClose = () => {
        if (isProcessing) return;
        setConfirmText('');
        onClose();
    };

    const handleConfirm = async () => {
        setIsProcessing(true);
        try {
            await onConfirm();
            const successMessage = isGrant
                ? `Successfully granted administrator privileges to ${memberName}`
                : `Successfully revoked administrator privileges from ${memberName}`;
            toast.success(successMessage);
            onClose();
        } catch (error: unknown) {
            let message = `Failed to ${isGrant ? 'grant' : 'revoke'} admin rights. Please try again.`;
            if (isAxiosError(error)) {
                message = error?.response?.data?.error || message;
            }
            toast.error(message);
        } finally {
            setIsProcessing(false);
            setConfirmText('');
        }
    };

    if (!isOpen) return null;

    const config = {
        grant: { title: 'Make admin', buttonLabel: 'Make admin', icon: <Shield size={15} /> },
        revoke: {
            title: 'Revoke admin',
            buttonLabel: 'Revoke admin',
            icon: <ShieldOff size={15} />,
        },
    };

    const { title, buttonLabel, icon } = config[isGrant ? 'grant' : 'revoke'];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35">
            <div
                className="w-[90vw] max-w-md rounded-xl bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start justify-between px-6 pt-6 pb-1.5">
                    <h1 className="flex items-center gap-2 text-base font-semibold text-black">
                        {icon}
                        {title}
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
                        <span className="font-semibold text-gray-900">{memberName}</span> will have
                        their administrator privileges{' '}
                        <span className="font-semibold text-gray-900">
                            {action === 'grant' ? 'granted' : 'revoked'}
                        </span>{' '}
                        for <span className="font-semibold text-gray-900">{workspaceName}</span>.
                    </p>

                    <p className="mb-3 text-sm text-gray-700">
                        To confirm, type the workspace name below.
                    </p>

                    <input
                        type="text"
                        value={confirmText}
                        onChange={(e) => setConfirmText(e.target.value)}
                        className="w-full rounded-lg border border-gray-200 bg-white py-2 px-3 text-base outline-none transition placeholder:text-gray-400 focus:border-gray-400"
                    />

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
                            className="rounded-lg bg-black px-6 py-2 text-sm font-medium text-white transition-colors hover:cursor-pointer hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isProcessing ? `${buttonLabel}...` : buttonLabel}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
