import api from '../../../api/axios';
import toast from 'react-hot-toast';
import { useState, type SubmitEvent } from 'react';
import { X, TriangleAlert, UserX } from 'lucide-react';
import { type DeleteAccountModalProps } from '../../types';

export const DeleteAccountModal = ({ isOpen, onClose, onDeleted }: DeleteAccountModalProps) => {
    const [confirmationText, setConfirmationText] = useState('');
    const [isDeleting, setIsDeleting] = useState(false);

    const resetAndClose = () => {
        if (isDeleting) return;
        setConfirmationText('');
        onClose();
    };

    const handleSubmit = async (e: SubmitEvent) => {
        e.preventDefault();

        if (confirmationText.trim().toUpperCase() !== 'DELETE') {
            toast.error('Type DELETE to confirm');
            return;
        }

        setIsDeleting(true);
        try {
            await api.delete('/users/me');
            toast.success('Account deleted successfully');
            setConfirmationText('');
            onDeleted();
        } catch (error: any) {
            toast.error(error?.response?.data?.error || 'Failed to delete account');
        } finally {
            setIsDeleting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35"
            onClick={resetAndClose}>
            <div
                className="w-full max-w-125 rounded-xl bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}>
                <div className="flex items-start justify-between px-6 pt-6 pb-1.5">
                    <h1 className="text-[16px] font-semibold text-black flex items-center gap-1.5">
                        <UserX size={15} />
                        Delete account
                    </h1>
                    <button
                        type="button"
                        onClick={resetAndClose}
                        className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition"
                        aria-label="Close delete account modal">
                        <X size={17} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="px-6 pb-6">
                    <p className="max-w-90 text-[16px] text-[#5B5B5B] mb-5">
                        This action permanently removes your account and all related data.
                    </p>

                    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 mb-4 flex items-start gap-3">
                        <TriangleAlert size={15} className="mt-0.5 text-red-600 shrink-0" />
                        <p className="text-sm text-red-700">
                            Type <span className="font-semibold">DELETE</span> to confirm this action.
                        </p>
                    </div>

                    <input
                        type="text"
                        value={confirmationText}
                        onChange={(e) => setConfirmationText(e.target.value)}
                        placeholder="Type DELETE"
                        className="w-full h-11 px-4 border border-gray-300 rounded-lg outline-none focus:border-gray-400"
                        required
                        autoFocus
                    />

                    <div className="mt-6 flex justify-end">
                        <button
                            type="submit"
                            disabled={isDeleting}
                            className="w-full bg-red-600 text-white py-3.5 rounded-lg font-medium hover:opacity-90 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                            {isDeleting ? 'Deleting account...' : 'Delete account'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
