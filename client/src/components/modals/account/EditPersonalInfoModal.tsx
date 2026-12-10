import api from '../../../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useEffect, useState, type SubmitEvent } from 'react';
import { X, UserRoundPen } from 'lucide-react';

import { AVATAR_COLOR_OPTIONS, isAvatarColor } from '../../../constants/avatarColors';
import type { AvatarColor } from '../../../types/domain';

interface EditPersonalInfoModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialName: string;
    initialEmail: string;
    initialAvatarColor: AvatarColor;
    onUpdated: (updated: { name: string; email: string; avatarColor: AvatarColor }) => void;
}

export const EditPersonalInfoModal = ({
    isOpen,
    initialName,
    initialEmail,
    initialAvatarColor,
    onClose,
    onUpdated,
}: EditPersonalInfoModalProps) => {
    const [name, setName] = useState(initialName);
    const [email, setEmail] = useState(initialEmail);
    const [avatarColor, setAvatarColor] = useState(initialAvatarColor);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        setName(initialName);
        setEmail(initialEmail);
        setAvatarColor(initialAvatarColor);
    }, [isOpen, initialName, initialEmail, initialAvatarColor]);

    const handleClose = () => {
        if (isSubmitting) return;
        onClose();
    };

    const handleSubmit = async (e: SubmitEvent) => {
        e.preventDefault();
        const trimmedName = name.trim();
        const trimmedEmail = email.trim();

        if (!trimmedName || !trimmedEmail) {
            toast.error('Name and email are required');
            return;
        }

        setIsSubmitting(true);
        try {
            const response = await api.put('/users/me', {
                name: trimmedName,
                email: trimmedEmail,
                avatarColor,
            });

            const savedAvatarColor = isAvatarColor(response.data?.avatarColor)
                ? response.data.avatarColor
                : avatarColor;
            onUpdated({
                name: response.data?.name ?? trimmedName,
                email: response.data?.email ?? trimmedEmail,
                avatarColor: savedAvatarColor,
            });

            toast.success('Personal info updated successfully');
            onClose();
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error?.response?.data?.error || 'Failed to update personal info'
                : 'Failed to update personal info';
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
                        <UserRoundPen size={15} />
                        Edit personal info
                    </h1>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition"
                        aria-label="Close edit personal info modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="px-6 pb-6">
                    <p className="max-w-87.5 text-[15px] text-gray-700 mb-4">
                        Keep your account information up to date.
                    </p>

                    <div className="space-y-3">
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Full name"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:border-gray-400 text-base"
                            pattern="[\p{L}\p{M} ]+"
                            title="Use letters and spaces only"
                            required
                            autoFocus
                        />

                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Email address"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:border-gray-400 text-base"
                            required
                        />

                        <fieldset>
                            <legend className="mb-2 text-sm font-medium text-gray-700">
                                Profile color
                            </legend>
                            <div className="flex items-center gap-2">
                                {AVATAR_COLOR_OPTIONS.map((option) => (
                                    <button
                                        key={option.value}
                                        type="button"
                                        aria-label={`${option.label} profile color`}
                                        aria-pressed={avatarColor === option.value}
                                        title={option.label}
                                        onClick={() => setAvatarColor(option.value)}
                                        className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition-colors hover:cursor-pointer ${
                                            avatarColor === option.value
                                                ? 'border-gray-900'
                                                : 'border-transparent'
                                        }`}
                                    >
                                        <span
                                            className={`h-6 w-6 rounded-full ${option.swatch}`}
                                        />
                                    </button>
                                ))}
                            </div>
                        </fieldset>
                    </div>

                    <div className="mt-4 flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="rounded-lg border border-gray-300 py-2 px-6 bg-white text-sm font-medium text-gray-700 transition-colors hover:cursor-pointer hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="bg-black text-white py-2 px-6 rounded-lg text-sm font-medium hover:opacity-80 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {isSubmitting ? 'Saving changes...' : 'Save changes'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
