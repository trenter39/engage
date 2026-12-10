import api from '../api/axios';
import toast from 'react-hot-toast';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { useLoaderData, useNavigate } from 'react-router-dom';
import { Plus, UserRound, Pencil, LogOut, Lock, UserRoundX } from 'lucide-react';

import { CreateWorkspaceModal, EditWorkspaceModal } from '../components/modals/workspace';
import {
    ChangePasswordModal,
    EditPersonalInfoModal,
    DeleteAccountModal,
} from '../components/modals/account';
import { WorkspaceCard } from '../components/WorkspaceCard';
import UserInitials from '../components/UserInitials';
import { isAvatarColor } from '../constants/avatarColors';
import type { AvatarColor } from '../types/domain';

import { WORKSPACES_UPDATED_EVENT } from '../constants/events';

import { clearStoredWorkspaceId, getStoredUserId } from '../utils/workspaceStorage';
import { getInitials } from '../utils/nameUtils';

import { type AccountLoaderData } from './loaders/AccountPage.loader';
import { type Workspace } from '../types/domain';

export const AccountPage = () => {
    const loaderData = useLoaderData() as AccountLoaderData;
    const storedUserRaw = localStorage.getItem('user');
    const storedUser = storedUserRaw ? JSON.parse(storedUserRaw) : null;

    const [profile, setProfile] = useState({
        id: Number(storedUser?.id) || 0,
        name: storedUser?.name || 'User',
        email: storedUser?.email || 'user@example.com',
        avatarColor: isAvatarColor(storedUser?.avatarColor) ? storedUser.avatarColor : 'rose',
    });

    const [workspaces, setWorkspaces] = useState<Workspace[]>(loaderData.workspaces);

    const [isCreateWorkspaceModalOpen, setIsCreateWorkspaceModalOpen] = useState(false);
    const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
    const [isEditPersonalInfoOpen, setIsEditPersonalInfoOpen] = useState(false);
    const [isDeleteAccountOpen, setIsDeleteAccountOpen] = useState(false);

    const [editingWorkspace, setEditingWorkspace] = useState<Workspace | null>(null);

    const fetchWorkspaces = async () => {
        try {
            const response = await api.get('/workspaces');
            setWorkspaces(response.data);
        } catch (error: unknown) {
            const message = isAxiosError(error)
                ? error?.response?.data?.error || 'Failed to load workspaces'
                : 'Failed to load workspaces';
            toast.error(message);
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
                workspace.id === updatedWorkspace.id
                    ? { ...workspace, ...updatedWorkspace }
                    : workspace
            )
        );
        setEditingWorkspace(null);
        window.dispatchEvent(new Event(WORKSPACES_UPDATED_EVENT));
    };

    const handleLogout = () => {
        clearStoredWorkspaceId(getStoredUserId());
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

    const handleProfileUpdated = (updated: {
        name: string;
        email: string;
        avatarColor: AvatarColor;
    }) => {
        const updatedProfile = {
            ...profile,
            name: updated.name,
            email: updated.email,
            avatarColor: updated.avatarColor,
        };

        setProfile(updatedProfile);
        localStorage.setItem('user', JSON.stringify(updatedProfile));
    };

    const handleAccountDeleted = () => {
        clearStoredWorkspaceId(getStoredUserId());
        localStorage.removeItem('user');
        navigate('/login', { replace: true });
    };

    const userName = profile.name;
    const userEmail = profile.email;
    const userId = profile.id;
    const initials = getInitials(userName);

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
                        <div className="overflow-hidden mb-4">
                            <div className="flex items-center justify-between p-3">
                                <span className="font-semibold text-black text-base">Profile</span>
                                <button
                                    onClick={() => setIsEditPersonalInfoOpen(true)}
                                    className="rounded-lg border border-gray-200 text-sm text-gray-500 hover:cursor-pointer px-3 py-1.5 transition-colors hover:text-black"
                                >
                                    <span className="flex items-center gap-2 font-semibold">
                                        <Pencil size={15} />
                                        <span>Edit</span>
                                    </span>
                                </button>
                            </div>

                            <div className="border border-gray-200 rounded-lg px-4 py-3">
                                {/* Profile Picture Section */}
                                <div className="flex items-center justify-between py-1">
                                    <p className="text-sm font-semibold text-black">
                                        Profile picture
                                    </p>
                                    <div className="flex justify-end">
                                        <UserInitials
                                            initials={initials}
                                            size="xl"
                                            avatarColor={profile.avatarColor}
                                        />
                                    </div>
                                </div>

                                <div className="h-px bg-gray-200 my-2" />
                                {/* Full Name Section */}
                                <div className="flex items-center justify-between py-3">
                                    <p className="text-sm font-semibold text-black">Full name</p>
                                    <p className="text-sm text-black">{userName}</p>
                                </div>

                                <div className="h-px bg-gray-200 my-2" />

                                {/* Email Section */}
                                <div className="flex items-center justify-between py-3">
                                    <p className="text-sm font-semibold text-black">Email</p>
                                    <p className="text-sm text-black">{userEmail}</p>
                                </div>
                            </div>
                        </div>

                        <div className="mb-4">
                            <div className="p-3">
                                <span className="font-semibold text-black text-base">Settings</span>
                            </div>

                            <div className="border border-gray-200 rounded-lg px-4 py-3">
                                <div className="flex items-center justify-between gap-3 py-2">
                                    <div className="flex items-center gap-3">
                                        <Lock size={15} />
                                        <p className="text-sm font-semibold text-black">
                                            Change password
                                        </p>
                                    </div>
                                    <button
                                        onClick={handleChangePassword}
                                        className="text-sm border border-gray-200 rounded-lg px-4 py-1.5 font-medium text-gray-700 hover:bg-gray-50 hover:cursor-pointer transition-colors"
                                    >
                                        Change
                                    </button>
                                </div>

                                <div className="h-px bg-gray-200 my-2" />

                                <div className="flex items-center justify-between gap-3 py-2">
                                    <div className="flex items-center gap-3">
                                        <LogOut size={15} />
                                        <p className="text-sm font-semibold text-black">Logout</p>
                                    </div>
                                    <button
                                        onClick={handleLogout}
                                        className="text-sm border border-gray-200 rounded-lg px-4 py-1.5 font-medium text-gray-700 hover:bg-gray-50 hover:cursor-pointer transition-colors"
                                    >
                                        Logout
                                    </button>
                                </div>

                                <div className="h-px bg-gray-200 my-2" />

                                <div className="flex items-center justify-between gap-3 py-2">
                                    <div className="flex items-center gap-3">
                                        <UserRoundX size={15} />
                                        <p className="text-sm font-semibold text-black">
                                            Delete account
                                        </p>
                                    </div>
                                    <button
                                        onClick={handleDeleteAccount}
                                        className="text-sm border border-gray-200 rounded-lg px-4 py-1.5 font-medium text-gray-700 hover:bg-red-50 hover:text-red-600 hover:cursor-pointer transition-colors"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col xl:min-h-0">
                        <div className="w-full flex items-center justify-between p-3">
                            <span className="font-semibold text-black text-base">
                                Your workspaces
                            </span>
                            <button
                                onClick={() => setIsCreateWorkspaceModalOpen(true)}
                                className=" rounded-lg border border-gray-200 text-sm text-gray-500 hover:text-black hover:cursor-pointer px-3 py-1.5 transition-colors"
                            >
                                <span className="flex items-center gap-2 font-semibold">
                                    <Plus size={15} />
                                    <span>Create</span>
                                </span>
                            </button>
                        </div>

                        <div className="bg-[#f4f4f5] rounded-xl p-3.5 xl:flex-1 xl:min-h-0 overflow-visible xl:overflow-auto mb-4">
                            {workspaces.length === 0 ? (
                                <div className="rounded-lg border border-gray-200 bg-white px-4 py-5 text-center">
                                    <p className="text-sm font-medium text-black">
                                        No workspaces yet
                                    </p>
                                    <p className="mt-1 text-sm text-gray-500">
                                        Create your first workspace to start organizing projects and
                                        inviting teammates.
                                    </p>
                                    <button
                                        onClick={() => setIsCreateWorkspaceModalOpen(true)}
                                        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-black px-3 py-2 text-sm font-medium text-white hover:opacity-90 hover:cursor-pointer transition-colors"
                                    >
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
                isOpen={isCreateWorkspaceModalOpen}
                onClose={() => setIsCreateWorkspaceModalOpen(false)}
                onCreated={handleWorkspaceCreated}
            />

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
                initialAvatarColor={profile.avatarColor}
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
