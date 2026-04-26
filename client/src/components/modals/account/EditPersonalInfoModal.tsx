import api from '../../../api/axios';
import toast from 'react-hot-toast';
import { useEffect, useState, type SubmitEvent } from 'react';
import { X, UserRound } from 'lucide-react';
import { type EditPersonalInfoModalProps } from '../../types';

export const EditPersonalInfoModal = ({
    isOpen,
    onClose,
    initialName,
    initialEmail,
    initialRole,
    onUpdated,
}: EditPersonalInfoModalProps) => {
    const [name, setName] = useState(initialName);
    const [email, setEmail] = useState(initialEmail);
    const [role, setRole] = useState(initialRole);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        setName(initialName);
        setEmail(initialEmail);
        setRole(initialRole);
    }, [isOpen, initialName, initialEmail, initialRole]);

    const handleClose = () => {
        if (isSubmitting) return;
        onClose();
    };

    const handleSubmit = async (e: SubmitEvent) => {
        e.preventDefault();
        const trimmedName = name.trim();
        const trimmedEmail = email.trim();
        const trimmedRole = role.trim();

        if (!trimmedName || !trimmedEmail) {
            toast.error('Name and email are required');
            return;
        }

        setIsSubmitting(true);
        try {
            const response = await api.put('/users/me', {
                name: trimmedName,
                email: trimmedEmail,
                role: trimmedRole || null,
            });

            onUpdated({
                name: response.data?.name ?? trimmedName,
                email: response.data?.email ?? trimmedEmail,
                role: response.data?.role ?? trimmedRole,
            });

            toast.success('Personal info updated successfully');
            onClose();
        } catch (error: any) {
            toast.error(error?.response?.data?.error || 'Failed to update personal info');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35"
            onClick={handleClose}>
            <div
                className="w-full max-w-125 rounded-xl bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}>
                <div className="flex items-start justify-between px-6 pt-6 pb-1.5">
                    <h1 className="text-[16px] font-semibold text-black flex items-center gap-1.5">
                        <UserRound size={15} />
                        Edit personal info
                    </h1>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition"
                        aria-label="Close edit personal info modal">
                        <X size={17} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="px-6 pb-6">
                    <p className="max-w-90 text-[16px] text-[#5B5B5B] mb-5">
                        Update your name, email, and role.
                    </p>

                    <div className="space-y-3">
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Full name"
                            className="w-full h-11 px-4 border border-gray-300 rounded-lg outline-none focus:border-gray-400"
                            required
                            autoFocus
                        />

                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Email address"
                            className="w-full h-11 px-4 border border-gray-300 rounded-lg outline-none focus:border-gray-400"
                            required
                        />

                        <input
                            type="text"
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                            placeholder="Job title / role"
                            className="w-full h-11 px-4 border border-gray-300 rounded-lg outline-none focus:border-gray-400"
                        />
                    </div>

                    <div className="mt-6 flex justify-end">
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full bg-black text-white py-3.5 rounded-lg font-medium hover:opacity-90 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                            {isSubmitting ? 'Saving changes...' : 'Save changes'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
