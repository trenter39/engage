import api from '../../../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link as LinkIcon, X } from 'lucide-react';

interface InvitePeopleModalProps {
    isOpen: boolean;
    onClose: () => void;
    workspaceId: number | null;
    workspaceName?: string;
}

export const InvitePeopleModal = ({
    isOpen,
    onClose,
    workspaceId,
    workspaceName,
}: InvitePeopleModalProps) => {
    const [inviteToken, setInviteToken] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const inviteLink = useMemo(() => {
        if (!inviteToken) return '';
        const appOrigin = window.location.origin;
        return `${appOrigin}/join?invite=${inviteToken}`;
    }, [inviteToken]);

    const fetchInviteToken = useCallback(async () => {
        if (!workspaceId) return;
        setIsLoading(true);
        try {
            const response = await api.get(`/workspaces/${workspaceId}`);
            const token = response.data?.workspace?.inviteToken;

            if (!token) {
                setInviteToken('');
                toast.error('Invite token is unavailable for this workspace');
                return;
            }

            setInviteToken(token);
        } catch (error: unknown) {
            setInviteToken('');
            const message = isAxiosError(error)
                ? error?.response?.data?.error || 'Failed to load invite link'
                : 'Failed to load invite link';
            toast.error(message);
        } finally {
            setIsLoading(false);
        }
    }, [workspaceId]);

    useEffect(() => {
        if (!isOpen || !workspaceId) return;
        fetchInviteToken();
    }, [isOpen, workspaceId, fetchInviteToken]);

    const handleClose = () => {
        setInviteToken('');
        onClose();
    };

    const handleCopyInviteLink = async () => {
        if (!inviteLink) return;
        try {
            await navigator.clipboard.writeText(inviteLink);
            toast.success('Invitation link copied');
        } catch {
            toast.error('Failed to copy invitation link');
        }
    };

    if (!isOpen || !workspaceId) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35">
            <div
                className="w-[90vw] max-w-md rounded-xl bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start justify-between px-6 pt-6 pb-1.5">
                    <h1 className="text-base font-semibold text-black flex items-center gap-2">
                        <LinkIcon size={15} />
                        Invite member
                    </h1>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition"
                        aria-label="Close invite modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="px-6 mb-6">
                    <p className="max-w-87.5 text-[15px] text-gray-700 mb-4 overflow-x-auto">
                        Share this invitation link to let people join{' '}
                        <span className="font-semibold truncate">{workspaceName}</span>.
                    </p>

                    <div className="space-y-3">
                        <div className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 break-all">
                            {isLoading
                                ? 'Loading invitation link...'
                                : inviteLink || 'Invitation link is unavailable'}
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
                                type="button"
                                onClick={handleCopyInviteLink}
                                disabled={!inviteLink || isLoading}
                                className="bg-black text-white py-2 px-6 rounded-lg text-sm font-medium hover:opacity-80 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                Copy link
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
