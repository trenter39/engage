import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/axios';

const getWorkspaceIdFromPayload = (payload: any): number | null => {
    const directWorkspaceId = Number(payload?.workspaceId);
    if (!Number.isNaN(directWorkspaceId) && directWorkspaceId > 0) {
        return directWorkspaceId;
    }

    const nestedWorkspaceId = Number(payload?.workspace?.id);
    if (!Number.isNaN(nestedWorkspaceId) && nestedWorkspaceId > 0) {
        return nestedWorkspaceId;
    }

    const directId = Number(payload?.id);
    if (!Number.isNaN(directId) && directId > 0) {
        return directId;
    }

    return null;
};

export const JoinWorkspacePage = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const inviteToken = searchParams.get('invite')?.trim() ?? '';
    const user = localStorage.getItem('user');

    const [isJoining, setIsJoining] = useState(false);
    const [joinErrorMessage, setJoinErrorMessage] = useState('');

    const shortToken = useMemo(() => {
        if (!inviteToken) return '';
        if (inviteToken.length <= 14) return inviteToken;
        return `${inviteToken.slice(0, 8)}...${inviteToken.slice(-6)}`;
    }, [inviteToken]);

    const handleGoToLogin = () => {
        if (!inviteToken) {
            navigate('/login', { replace: true });
            return;
        }
        navigate(`/login?invite=${encodeURIComponent(inviteToken)}`, { replace: true });
    };

    const handleJoinWorkspace = async () => {
        if (!inviteToken || isJoining) return;

        setJoinErrorMessage('');
        setIsJoining(true);
        try {
            const response = await api.post(`/workspaces/join/${inviteToken}`);
            const workspaceId = getWorkspaceIdFromPayload(response.data);

            toast.success('You joined the workspace');

            if (workspaceId) {
                navigate(`/workspace/${workspaceId}/dashboard`, { replace: true });
                return;
            }

            navigate('/account', { replace: true });
        } catch (error: any) {
            const message = error?.response?.data?.message || 'Unable to join workspace';
            const workspaceId = getWorkspaceIdFromPayload(error?.response?.data);

            if (/already\s+a\s+member|already\s+member/i.test(message)) {
                toast.error(message);
                if (workspaceId) {
                    navigate(`/workspace/${workspaceId}/dashboard`, { replace: true });
                } else {
                    navigate('/account', { replace: true });
                }
                return;
            }

            setJoinErrorMessage(message);
            toast.error(message);
        } finally {
            setIsJoining(false);
        }
    };

    if (!inviteToken) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#f4f4f5] font-sans px-4">
                <div className="bg-white p-10 rounded-xl shadow-sm w-full max-w-125">
                    <h1 className="text-[24px] font-semibold text-black mb-3 text-center">Invitation link is invalid</h1>
                    <p className="text-[#5B5B5B] text-[16px] leading-relaxed text-center mb-6">
                        This invitation is missing a token. Please ask workspace owner for a fresh invite link.
                    </p>
                    <button
                        onClick={() => navigate('/login', { replace: true })}
                        className="w-full bg-black text-white py-3.5 rounded-lg font-medium hover:opacity-90 hover:cursor-pointer transition-colors">
                        Go to sign in
                    </button>
                </div>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#f4f4f5] font-sans px-4">
                <div className="bg-white p-10 rounded-xl shadow-sm w-full max-w-125">
                    <h1 className="text-[24px] font-semibold text-black mb-3 text-center">Sign in to continue invitation</h1>
                    <p className="text-[#5B5B5B] text-[16px] leading-relaxed text-center mb-6">
                        You were invited to a workspace. Please sign in or create an account to review and confirm joining.
                    </p>
                    <div className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm text-gray-600 bg-[#f4f4f5] text-center mb-4 break-all">
                        Invite token: {shortToken}
                    </div>
                    <button
                        onClick={handleGoToLogin}
                        className="w-full bg-black text-white py-3.5 rounded-lg font-medium hover:opacity-90 hover:cursor-pointer transition-colors">
                        Continue to sign in
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#f4f4f5] font-sans px-4">
            <div className="bg-white p-10 rounded-xl shadow-sm w-full max-w-125">
                <h1 className="text-[24px] font-semibold text-black mb-3 text-center">Join workspace</h1>
                <p className="text-[#5B5B5B] text-[16px] leading-relaxed text-center mb-6">
                    Confirm to join this workspace using your invitation link.
                </p>

                <div className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm text-gray-600 bg-[#f4f4f5] text-center mb-4 break-all">
                    Invite token: {shortToken}
                </div>

                {joinErrorMessage && (
                    <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {joinErrorMessage}
                    </div>
                )}

                <div className="space-y-2">
                    <button
                        onClick={handleJoinWorkspace}
                        disabled={isJoining}
                        className="w-full bg-black text-white py-3.5 rounded-lg font-medium hover:opacity-90 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                        {isJoining ? 'Joining workspace...' : 'Join workspace'}
                    </button>
                    <button
                        onClick={() => navigate('/account', { replace: true })}
                        className="w-full border border-gray-200 text-gray-700 py-3.5 rounded-lg font-medium hover:bg-gray-50 hover:cursor-pointer transition-colors">
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
};