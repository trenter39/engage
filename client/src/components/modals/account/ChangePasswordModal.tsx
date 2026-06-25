import api from '../../../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useState, type SubmitEvent } from 'react';
import { X, Lock, EyeClosed, Eye } from 'lucide-react';

interface ChangePasswordModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const ChangePasswordModal = ({ isOpen, onClose }: ChangePasswordModalProps) => {
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showOldPassword, setShowOldPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const resetAndClose = () => {
        if (isSubmitting) return;
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setShowOldPassword(false);
        setShowNewPassword(false);
        onClose();
    };

    const handleSubmit = async (e: SubmitEvent) => {
        e.preventDefault();

        if (!oldPassword || !newPassword || !confirmPassword) {
            toast.error('Please fill in all fields');
            return;
        }

        if (newPassword.length < 8) {
            toast.error('New password must be at least 8 characters');
            return;
        }

        if (newPassword !== confirmPassword) {
            toast.error('New password and confirmation do not match');
            return;
        }

        setIsSubmitting(true);
        try {
            await api.patch('/users/me/password', {
                oldPassword,
                newPassword,
            });

            toast.success('Password updated successfully');
            resetAndClose();
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error?.response?.data?.error || 'Failed to update password'
                : 'Failed to update password';
            toast.error(message);
        } finally {
            setIsSubmitting(false);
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
                        <Lock size={15} />
                        Change password
                    </h1>
                    <button
                        type="button"
                        onClick={resetAndClose}
                        className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition"
                        aria-label="Close change password modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="px-6 pb-6">
                    <p className="max-w-87.5 text-[15px] mb-4 text-gray-700">
                        Update password to keep your account secure.
                    </p>

                    <div className="space-y-3">
                        <div className="relative">
                            <input
                                type={showOldPassword ? 'text' : 'password'}
                                value={oldPassword}
                                onChange={(e) => setOldPassword(e.target.value)}
                                placeholder="Current password"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:border-gray-400 text-base"
                                required
                                autoFocus
                            />
                            <button
                                type="button"
                                onClick={() => setShowOldPassword((prev) => !prev)}
                                className="absolute inset-y-0 right-3 inline-flex items-center text-gray-500 hover:text-black hover:cursor-pointer transition-colors"
                                aria-label={
                                    showOldPassword
                                        ? 'Hide current password'
                                        : 'Show current password'
                                }
                            >
                                {showOldPassword ? <Eye size={15} /> : <EyeClosed size={15} />}
                            </button>
                        </div>

                        <div className="relative">
                            <input
                                type={showNewPassword ? 'text' : 'password'}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="New password"
                                className="w-full px-3 py-2 pr-11 border border-gray-300 rounded-lg outline-none focus:border-gray-400 text-base"
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowNewPassword((prev) => !prev)}
                                className="absolute inset-y-0 right-3 inline-flex items-center text-gray-500 hover:text-black hover:cursor-pointer transition-colors"
                                aria-label={
                                    showNewPassword ? 'Hide new password' : 'Show new password'
                                }
                            >
                                {showNewPassword ? <Eye size={15} /> : <EyeClosed size={15} />}
                            </button>
                        </div>

                        <div className="relative">
                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Confirm new password"
                                className="w-full px-3 py-2 pr-11 border border-gray-300 rounded-lg outline-none focus:border-gray-400 text-base"
                                required
                            />
                        </div>
                    </div>

                    <div className="mt-4 flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={resetAndClose}
                            className="rounded-lg border border-gray-300 py-2 px-6 bg-white text-sm font-medium text-gray-700 transition-colors hover:cursor-pointer hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="bg-black text-white py-2 px-6 rounded-lg text-sm font-medium hover:opacity-80 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {isSubmitting ? 'Changing password...' : 'Change password'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
