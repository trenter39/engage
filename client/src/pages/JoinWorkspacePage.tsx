import api from '../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

type JoinWorkspacePreview = {
    workspace: {
        id: number;
        name: string;
        membersCount: number;
    };
};

type JoinWorkspaceResponse = {
    message: string;
    workspaceId: number;
    workspaceName: string;
};

type JoinWorkspaceError = {
    error: string;
    workspaceId?: number;
    workspaceName?: string;
};

export const JoinWorkspacePage = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const inviteToken = searchParams.get('invite')?.trim() ?? '';
    const user = localStorage.getItem('user');

    const [isJoining, setIsJoining] = useState(false);
    const [joinErrorMessage, setJoinErrorMessage] = useState('');
    const [isPreviewLoading, setIsPreviewLoading] = useState(false);
    const [previewErrorMessage, setPreviewErrorMessage] = useState('');
    const [invitePreview, setInvitePreview] = useState<JoinWorkspacePreview['workspace'] | null>(
        null
    );

    useEffect(() => {
        if (!inviteToken) {
            setInvitePreview(null);
            setPreviewErrorMessage('');
            setIsPreviewLoading(false);
            return;
        }

        const fetchInvitePreview = async () => {
            setIsPreviewLoading(true);
            setPreviewErrorMessage('');
            try {
                const response = await api.get<JoinWorkspacePreview>(
                    `/workspaces/invite/${inviteToken}`
                );
                setInvitePreview(response.data?.workspace ?? null);
            } catch (error: unknown) {
                const message = isAxiosError(error)
                    ? error.response?.data?.error || 'Unable to load workspace invitation details'
                    : 'Unable to load workspace invitation details';
                setInvitePreview(null);
                setPreviewErrorMessage(message);
            } finally {
                setIsPreviewLoading(false);
            }
        };

        fetchInvitePreview();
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
            const response = await api.post<JoinWorkspaceResponse>(
                `/workspaces/join/${inviteToken}`
            );
            const workspaceId = response.data.workspaceId;

            toast.success('You joined the workspace successfully');

            if (workspaceId) {
                navigate(`/workspace/${workspaceId}/dashboard`, { replace: true });
                return;
            }

            navigate('/account', { replace: true });
        } catch (error: unknown) {
            if (isAxiosError<JoinWorkspaceError>(error)) {
                const data = error.response?.data;

                const message = data?.error || 'Unable to join workspace';

                if (/already\s+a\s+member/i.test(message)) {
                    toast.error(message);

                    if (data?.workspaceId) {
                        navigate(`/workspace/${data.workspaceId}/dashboard`, { replace: true });
                    } else {
                        navigate('/account', { replace: true });
                    }

                    return;
                }

                setJoinErrorMessage(message);
                toast.error(message);
            } else {
                const message = 'Unable to join workspace';
                setJoinErrorMessage(message);
                toast.error(message);
            }
        } finally {
            setIsJoining(false);
        }
    };

    if (!inviteToken) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#f4f4f5] font-sans px-4">
                <div className="bg-white p-10 rounded-xl shadow-sm w-full max-w-125">
                    <h1 className="text-2xl font-semibold text-black mb-3 text-center">
                        Invitation link is invalid
                    </h1>
                    <p className="text-[#5B5B5B] text-base leading-relaxed text-center mb-6">
                        This invitation is missing a token. Please ask workspace owner for a fresh
                        invite link.
                    </p>
                    <button
                        onClick={() => navigate('/login', { replace: true })}
                        className="w-full bg-black text-white py-3.5 rounded-lg font-medium hover:opacity-80 hover:cursor-pointer transition-colors"
                    >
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
                    <h1 className="text-2xl font-semibold text-black mb-3 text-center">
                        Sign in to accept invitation
                    </h1>
                    <p className="text-[#5B5B5B] text-base leading-relaxed text-center mb-6">
                        You were invited to a workspace. Please sign in or create an account to
                        review and confirm joining.
                    </p>

                    {isPreviewLoading ? (
                        <div className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm text-gray-600 bg-[#f4f4f5] text-center mb-4">
                            Loading workspace details...
                        </div>
                    ) : previewErrorMessage ? (
                        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 text-center">
                            {previewErrorMessage}
                        </div>
                    ) : invitePreview ? (
                        <div className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm text-gray-600 bg-[#f4f4f5] text-center mb-4">
                            <div className="font-medium text-gray-800">
                                Workspace: {invitePreview.name}
                            </div>
                            <div className="mt-1">Members: {invitePreview.membersCount}</div>
                        </div>
                    ) : null}

                    <button
                        onClick={handleGoToLogin}
                        className="w-full bg-black text-white py-3.5 rounded-lg font-medium hover:opacity-80 hover:cursor-pointer transition-colors"
                    >
                        Sign in to continue
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#f4f4f5] font-sans px-4">
            <div className="bg-white p-10 rounded-xl shadow-sm w-full max-w-125">
                <h1 className="text-2xl font-semibold text-black mb-3 text-center">
                    Join workspace
                </h1>
                <p className="text-[#5B5B5B] text-base leading-relaxed text-center mb-6">
                    Confirm to join this workspace using your invitation link.
                </p>
                {joinErrorMessage && (
                    <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {joinErrorMessage}
                    </div>
                )}
                {isPreviewLoading ? (
                    <div className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm text-gray-600 bg-[#f4f4f5] text-center mb-4">
                        Loading workspace details...
                    </div>
                ) : previewErrorMessage ? (
                    <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 text-center">
                        {previewErrorMessage}
                    </div>
                ) : invitePreview ? (
                    <div className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm text-gray-600 bg-[#f4f4f5] text-center mb-4">
                        <div className="font-medium text-gray-800 truncate">
                            {invitePreview.name}
                        </div>
                        <div className="mt-1">Members: {invitePreview.membersCount}</div>
                    </div>
                ) : null}

                <div className="mt-3 flex justify-end gap-2">
                    <button
                        onClick={() => navigate('/account', { replace: true })}
                        className="w-full border border-gray-200 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-50 hover:cursor-pointer transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleJoinWorkspace}
                        disabled={isJoining}
                        className="w-full bg-black text-white py-2 rounded-lg font-medium hover:opacity-80 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        {isJoining ? 'Joining workspace...' : 'Join workspace'}
                    </button>
                </div>
            </div>
        </div>
    );
};
