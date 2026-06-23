import api from '../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useState, type SubmitEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { clearStoredWorkspaceId, getStoredUserId } from '../utils/workspaceStorage';

export const FirstWorkspacePage = () => {
    const [workspaceName, setWorkspaceName] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();

    const user = localStorage.getItem('user');
    if (!user) {
        return <Navigate to="/login" replace />;
    }

    const handleCreateWorkspace = async (e: SubmitEvent) => {
        e.preventDefault();
        if (!workspaceName.trim() || isSubmitting) return;

        setIsSubmitting(true);
        try {
            const response = await api.post('/workspaces/', {
                name: workspaceName.trim(),
                description: null,
            });

            const createdWorkspace = response.data.workspace ?? response.data;
            toast.success('Workspace created successfully');
            navigate(`/workspace/${createdWorkspace.id}/dashboard`, { replace: true });
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error.response?.data?.error || 'Unable to create workspace'
                : 'Unable to create workspace';
            toast.error(message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSignOut = () => {
        clearStoredWorkspaceId(getStoredUserId());
        localStorage.removeItem('user');
        toast.success('You are logged out');
        navigate('/login', { replace: true });
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#f4f4f5] font-sans px-4">
            <div className="bg-white p-10 rounded-xl shadow-sm w-full max-w-125 transition-all duration-300">
                <div className="text-center mb-8">
                    <h1 className="text-[24px] font-semibold text-black mb-3">
                        Create your first workspace
                    </h1>
                    <p className="text-[#5B5B5B] text-[16px] leading-relaxed max-w-95 mx-auto">
                        Workspaces are top-level containers for your team's projects and tasks. Give
                        it a name to get started.
                    </p>
                </div>

                <form onSubmit={handleCreateWorkspace} className="space-y-4">
                    <input
                        type="text"
                        placeholder="Workspace Name"
                        className="w-full px-4 py-3.5 border border-gray-200 rounded-lg outline-none transition text-sm placeholder:text-gray-400 focus:border-gray-400"
                        value={workspaceName}
                        onChange={(e) => setWorkspaceName(e.target.value)}
                        required
                        autoFocus
                    />

                    <div className="pt-2">
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full bg-black text-white py-3.5 rounded-lg font-medium hover:opacity-90 hover:cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                        >
                            {isSubmitting ? 'Creating...' : 'Continue'}
                        </button>
                    </div>
                </form>

                <div className="mt-6 text-center text-[16px] text-gray-500">
                    Already have a workspace on Engage or logged in as a wrong account?{' '}
                    <button
                        type="button"
                        onClick={handleSignOut}
                        className="text-gray-700 underline underline-offset-2 hover:text-black hover:cursor-pointer transition-colors"
                    >
                        Sign out
                    </button>
                </div>
            </div>
        </div>
    );
};
