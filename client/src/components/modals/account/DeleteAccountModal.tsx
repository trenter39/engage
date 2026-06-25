import api from '../../../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useState, type SubmitEvent } from 'react';
import { X, UserRoundX } from 'lucide-react';

interface DeleteAccountModalProps {
    isOpen: boolean;
    onClose: () => void;
    onDeleted: () => void;
}

export const DeleteAccountModal = ({ isOpen, onClose, onDeleted }: DeleteAccountModalProps) => {
    const [password, setPassword] = useState('');
    const [isDeleting, setIsDeleting] = useState(false);

    const resetAndClose = () => {
        if (isDeleting) return;
        setPassword('');
        onClose();
    };

    const handleSubmit = async (e: SubmitEvent) => {
        e.preventDefault();

        if (!password) {
            toast.error('Enter current password to confirm');
            return;
        }

        setIsDeleting(true);
        try {
            await api.delete('/users/me', { data: { password } });
            toast.success('Account deleted successfully');
            setPassword('');
            onDeleted();
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error?.response?.data?.error || 'Failed to delete account'
                : 'Failed to delete account';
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
                    <h1 className="text-base font-semibold text-black flex items-center gap-2">
                        <UserRoundX size={15} />
                        Delete account
                    </h1>
                    <button
                        type="button"
                        onClick={resetAndClose}
                        className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition"
                        aria-label="Close delete account modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="px-6 pb-6">
                    <p className="max-w-87.5 text-[15px] text-gray-700 mb-4">
                        Your account and all related information will be permanently removed.
                    </p>

                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Current password"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:border-gray-400 text-base"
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
                            disabled={isDeleting || !password}
                            className="bg-red-600 text-white py-2 px-6 rounded-lg text-sm font-medium hover:opacity-90 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {isDeleting ? 'Deleting account...' : 'Delete account'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
