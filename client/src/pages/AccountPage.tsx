import api from '../api/axios';
import toast from 'react-hot-toast';
import { useState } from 'react';
import { type LoaderFunctionArgs, useLoaderData, useNavigate } from 'react-router-dom';
import { Plus, UserRound, Pencil, Camera, LogOut, Lock, UserX } from 'lucide-react';
import { CreateWorkspaceModal, EditWorkspaceModal } from '../components/modals/workspace';
import { ChangePasswordModal, EditPersonalInfoModal, DeleteAccountModal } from '../components/modals/account';
import { WorkspaceCard } from '../components/WorkspaceCard';
import { type Workspace } from '../types/domain';
import { WORKSPACES_UPDATED_EVENT } from '../constants/events';

type AccountLoaderData = {
    workspaces: Workspace[];
};

export const accountLoader = async (_args: LoaderFunctionArgs): Promise<AccountLoaderData> => {
    try {
        const response = await api.get('/workspaces');
        return { workspaces: response.data ?? [] };
    } catch {
        return { workspaces: [] };
    }
};

export const AccountPage = () => {
    const loaderData = useLoaderData() as AccountLoaderData;
    const storedUserRaw = localStorage.getItem('user');
    const storedUser = storedUserRaw ? JSON.parse(storedUserRaw) : null;

    const [profile, setProfile] = useState({
        id: Number(storedUser?.id) || 0,
        name: storedUser?.name || 'User',
        email: storedUser?.email || 'user@example.com',
        role: storedUser?.role || 'Not provided',
    });

    const [workspaces, setWorkspaces] = useState<Workspace[]>(loaderData.workspaces);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
    const [isEditPersonalInfoOpen, setIsEditPersonalInfoOpen] = useState(false);
    const [isDeleteAccountOpen, setIsDeleteAccountOpen] = useState(false);
    const [editingWorkspace, setEditingWorkspace] = useState<Workspace | null>(null);

    const fetchWorkspaces = async () => {
        try {
            const response = await api.get('/workspaces');
            setWorkspaces(response.data);
        } catch (error) {
            toast.error('Failed to load workspaces');
        }
    };
    const navigate = useNavigate();

    const handleWorkspaceCreated = (newWorkspace: Workspace) => {
        setWorkspaces((prev) => [...prev, newWorkspace]);
        window.dispatchEvent(new Event(WORKSPACES_UPDATED_EVENT));
    };

    const handleWorkspaceUpdated = (updatedWorkspace: Workspace) => {
        setWorkspaces((prev) =>
            prev.map((workspace) =>
                workspace.id === updatedWorkspace.id ? { ...workspace, ...updatedWorkspace } : workspace
            )
        );
        setEditingWorkspace(null);
        window.dispatchEvent(new Event(WORKSPACES_UPDATED_EVENT));
    };

    const handleLogout = () => {
        localStorage.removeItem('user');
        navigate('/login', { replace: true });
        toast.success('You are logged out');
    };

    const handleChangePassword = () => {
        setIsChangePasswordOpen(true);
    };

    const handleDeleteAccount = () => {
        setIsDeleteAccountOpen(true);
    };

    const handleProfileUpdated = (updated: { name: string; email: string; role: string }) => {
        const updatedProfile = {
            ...profile,
            name: updated.name,
            email: updated.email,
            role: updated.role || 'Not provided',
        };

        setProfile(updatedProfile);
        localStorage.setItem('user', JSON.stringify(updatedProfile));
    };

    const handleAccountDeleted = () => {
        localStorage.removeItem('user');
        navigate('/login', { replace: true });
    };

    const userName = profile.name;
    const userEmail = profile.email;
    const userRole = profile.role;
    const userId = profile.id;
    const initials = userName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part: string) => part[0]?.toUpperCase())
        .join('') || 'U';

    return (
        <div className="flex h-full flex-col bg-white">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between text-sm">
                <div className="flex items-center gap-1 font-semibold text-black">
                    <UserRound size={15} />
                    <span>Account</span>
                </div>
            </div>

            {/* Content */}
            <div className="w-full flex-1 min-h-0 p-6 flex flex-col gap-4">
                <div className="w-full max-w-260 mx-auto grid grid-cols-1 xl:grid-cols-[500px_1fr] gap-4 xl:flex-1 xl:min-h-0">
                    <div className="flex flex-col xl:min-h-0">
                        <div className="flex items-center justify-between border border-gray-200 rounded-lg p-3 bg-white mb-2.5">
                            <span className="font-semibold text-black text-sm">Personal profile</span>
                            <button
                                onClick={() => setIsEditPersonalInfoOpen(true)}
                                className="text-gray-500 hover:text-black hover:cursor-pointer p-1 transition-colors">
                                <Pencil size={15} />
                            </button>
                        </div>

                        <div className="border border-gray-200 rounded-lg py-9 px-6 bg-white mb-2.5">
                            <div className="flex items-center justify-center gap-10">
                                <div className="min-w-30 flex flex-col items-center gap-4">
                                    <div className="w-24 h-24 rounded-full bg-gray-200 text-gray-800 flex items-center justify-center text-3xl font-semibold">
                                        {initials}
                                    </div>
                                    <button className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-black hover:cursor-pointer transition-colors">
                                        <Camera size={15} />
                                        Update picture
                                    </button>
                                </div>

                                <div className="space-y-2 text-sm">
                                    <div>
                                        <p className="text-gray-500 text-[13px]">Full Name</p>
                                        <p className="font-semibold text-black">{userName}</p>
                                    </div>
                                    <div>
                                        <p className="text-gray-500 text-[13px]">Email Address</p>
                                        <p className="font-semibold text-black">{userEmail}</p>
                                    </div>
                                    <div>
                                        <p className="text-gray-500 text-[13px]">Job Title / Role</p>
                                        <p className="font-semibold text-black">{userRole}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="border border-gray-200 rounded-lg p-3 bg-white mb-2.5">
                            <span className="font-semibold text-black text-sm">Settings</span>
                        </div>

                        <div className="w-full border border-gray-200 rounded-lg bg-white px-4 py-3">
                            <div className="flex items-center justify-between gap-3 py-2">
                                <div className="flex items-center gap-3">
                                    <Lock size={15} />
                                    <div>
                                        <p className="text-sm font-semibold text-black">Change password</p>
                                        <p className="text-sm text-gray-500 max-w-full">Update your password to keep your account secure</p>
                                    </div>
                                </div>
                                <button
                                    onClick={handleChangePassword}
                                    className="text-sm border border-gray-200 rounded-lg px-4 py-1.5 font-medium text-gray-700 hover:bg-gray-50 hover:cursor-pointer transition-colors">
                                    Change
                                </button>
                            </div>

                            <div className="h-px bg-gray-200 my-2" />

                            <div className="flex items-center justify-between gap-3 py-2">
                                <div className="flex items-center gap-3">
                                    <LogOut size={15} />
                                    <div>
                                        <p className="text-sm font-semibold text-black">Logout</p>
                                        <p className="text-sm text-gray-500 max-w-full">Sign out of your account on this device</p>
                                    </div>
                                </div>
                                <button
                                    onClick={handleLogout}
                                    className="text-sm border border-gray-200 rounded-lg px-4 py-1.5 font-medium text-gray-700 hover:bg-gray-50 hover:cursor-pointer transition-colors">
                                    Sign out
                                </button>
                            </div>

                            <div className="h-px bg-gray-200 my-2" />

                            <div className="flex items-center justify-between gap-3 py-2">
                                <div className="flex items-center gap-3">
                                    <UserX size={15} />
                                    <div>
                                        <p className="text-sm font-semibold text-black">Delete account</p>
                                        <p className="text-sm text-gray-500 max-w-full">Permanently remove your account and all data</p>
                                    </div>
                                </div>
                                <button
                                    onClick={handleDeleteAccount}
                                    className="text-sm border border-gray-200 rounded-lg px-4 py-1.5 font-medium text-gray-700 hover:bg-red-50 hover:text-red-600 hover:cursor-pointer transition-colors">
                                    Delete
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col xl:min-h-0">
                        <div className="w-full flex items-center justify-between border border-gray-200 rounded-lg p-3 mb-2.5 bg-white">
                            <span className="font-semibold text-black text-sm">Your workspaces</span>
                            <button
                                onClick={() => setIsCreateModalOpen(true)}
                                className="text-gray-500 hover:text-black hover:cursor-pointer p-1 transition-colors">
                                <Plus size={15} />
                            </button>
                        </div>

                        <div className="bg-[#f4f4f5] rounded-xl p-3.5 xl:flex-1 xl:min-h-0 overflow-visible xl:overflow-auto mb-4">
                            {workspaces.length === 0 ? (
                                <div className="rounded-lg border border-gray-200 bg-white px-4 py-5 text-center">
                                    <p className="text-sm font-medium text-black">No workspaces yet</p>
                                    <p className="mt-1 text-sm text-gray-500">
                                        Create your first workspace to start organizing projects and inviting teammates.
                                    </p>
                                    <button
                                        onClick={() => setIsCreateModalOpen(true)}
                                        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-black px-3 py-2 text-sm font-medium text-white hover:opacity-90 hover:cursor-pointer transition-colors">
                                        <Plus size={14} /> Create workspace
                                    </button>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-2 items-stretch">
                                    {workspaces.map((workspace) => (
                                        <WorkspaceCard
                                            key={workspace.id}
                                            workspace={workspace}
                                            isOwner={Number(workspace.ownerId) === userId}
                                            onRefresh={fetchWorkspaces}
                                            onEdit={setEditingWorkspace}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <CreateWorkspaceModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onCreated={handleWorkspaceCreated} />

            <EditWorkspaceModal
                isOpen={Boolean(editingWorkspace)}
                workspace={editingWorkspace}
                onClose={() => setEditingWorkspace(null)}
                onUpdated={handleWorkspaceUpdated}
            />

            <ChangePasswordModal
                isOpen={isChangePasswordOpen}
                onClose={() => setIsChangePasswordOpen(false)}
            />

            <EditPersonalInfoModal
                isOpen={isEditPersonalInfoOpen}
                onClose={() => setIsEditPersonalInfoOpen(false)}
                initialName={profile.name}
                initialEmail={profile.email}
                initialRole={profile.role === 'Not provided' ? '' : profile.role}
                onUpdated={handleProfileUpdated}
            />

            <DeleteAccountModal
                isOpen={isDeleteAccountOpen}
                onClose={() => setIsDeleteAccountOpen(false)}
                onDeleted={handleAccountDeleted}
            />
        </div>
    );
};