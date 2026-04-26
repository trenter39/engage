import api from '../../../api/axios';
import toast from 'react-hot-toast';
import { useEffect, useMemo, useState } from 'react';
import { Link as LinkIcon, X } from 'lucide-react';
import { type InvitePeopleModalProps } from '../../types';

export const InvitePeopleModal = ({ isOpen, onClose, workspaceId, workspaceName }: InvitePeopleModalProps) => {
    const [inviteToken, setInviteToken] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const inviteLink = useMemo(() => {
        if (!inviteToken) return '';
        const appOrigin = window.location.origin;
        return `${appOrigin}/join?invite=${inviteToken}`;
    }, [inviteToken, workspaceId]);

    const fetchInviteToken = async () => {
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
        } catch (error) {
            setInviteToken('');
            toast.error('Failed to load invite link');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (!isOpen || !workspaceId) return;
        fetchInviteToken();
    }, [isOpen, workspaceId]);

    const handleClose = () => {
        setInviteToken('');
        onClose();
    };

    const handleCopyInviteLink = async () => {
        if (!inviteLink) return;
        try {
            await navigator.clipboard.writeText(inviteLink);
            toast.success('Invitation link copied');
        } catch (error) {
            toast.error('Failed to copy invitation link');
        }
    };

    if (!isOpen || !workspaceId) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35"
            onClick={handleClose}>
            <div
                className="w-full max-w-125 rounded-xl bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}>
                <div className="flex items-start justify-between px-6 pt-6 pb-1.5">
                    <h1 className="text-[16px] font-semibold text-black flex items-center gap-1.5">
                        <LinkIcon size={15} />
                        Invite people
                    </h1>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition"
                        aria-label="Close invite modal">
                        <X size={17} />
                    </button>
                </div>

                <div className="px-6 mb-6">
                    <p className="max-w-87.5 text-[16px] text-[#5B5B5B] mb-5">
                        Share this invitation link to let people join {workspaceName ? `workspace “${workspaceName}”` : 'your workspace'}.
                    </p>

                    <div className="space-y-3">
                        <div className="w-full min-h-11 px-4 py-3 border border-gray-200 rounded-lg text-sm text-gray-700 break-all bg-[#f4f4f5]">
                            {isLoading ? 'Loading invitation link...' : inviteLink || 'Invitation link is unavailable'}
                        </div>

                        <button
                            type="button"
                            onClick={handleCopyInviteLink}
                            disabled={!inviteLink || isLoading}
                            className="w-full bg-black text-white py-3.5 rounded-lg font-medium hover:opacity-90 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                            Copy link
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};