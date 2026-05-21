import api from '../api/axios';
import toast from 'react-hot-toast';
import { useEffect, useState } from 'react';
import {
    Briefcase, Pencil, Settings, ChevronRight, SquareArrowOutUpRight, Trash, DoorOpen, Hash, UsersRound
} from 'lucide-react';
import { type LoaderFunctionArgs, Link, useLoaderData, useNavigate } from 'react-router-dom';
import { type Workspace, type WorkspaceMember, type WorkspaceMemberRole } from '../types/domain';
import { formatDateShort } from '../utils/dateHelpers';
import { DeleteWorkspaceModal } from '../components/modals/workspace/DeleteWorkspaceModal';
import { EditWorkspaceModal } from '../components/modals/workspace/EditWorkspaceModal';
import { LeaveWorkspaceModal } from '../components/modals/workspace/LeaveWorkspaceModal';
import { WORKSPACES_UPDATED_EVENT } from '../constants/events';

type SettingsLoaderData = {
    workspaceId: string;
    workspace: Workspace | null;
    currentUserRole: WorkspaceMemberRole | null;
};

export const settingsLoader = async ({ params }: LoaderFunctionArgs): Promise<SettingsLoaderData> => {
    const workspaceId = params.workspaceId ?? '';

    if (!workspaceId) {
        return {
            workspaceId: '',
            workspace: null,
            currentUserRole: null,
        };
    }

    try {
        const [workspaceResponse, membersResponse] = await Promise.all([
            api.get(`/workspaces/${workspaceId}`),
            api.get(`/workspaces/${workspaceId}/members`),
        ]);

        const storedUserRaw = localStorage.getItem('user');
        const storedUser = storedUserRaw ? JSON.parse(storedUserRaw) : null;
        const currentUserId = Number(storedUser?.id) || 0;

        const members = membersResponse.data?.users ?? [];
        const currentMember = (members as WorkspaceMember[]).find((member) => Number(member.id) === currentUserId) ?? null;

        return {
            workspaceId,
            workspace: workspaceResponse.data?.workspace ?? null,
            currentUserRole: currentMember?.role ?? null,
        };
    } catch {
        return {
            workspaceId,
            workspace: null,
            currentUserRole: null,
        };
    }
};

export const WorkspaceSettingsPage = () => {
    const loaderData = useLoaderData() as SettingsLoaderData;
    const navigate = useNavigate();

    const [workspace, setWorkspace] = useState<Workspace | null>(loaderData.workspace);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
    const [isCopied, setIsCopied] = useState(false);

    const currentUserRole = loaderData.currentUserRole;
    const canManageWorkspace = currentUserRole === 'owner' || currentUserRole === 'admin';
    const isOwner = currentUserRole === 'owner';

    useEffect(() => {
        setWorkspace(loaderData.workspace);
        setIsEditModalOpen(false);
        setIsDeleteModalOpen(false);
        setIsLeaveModalOpen(false);
    }, [loaderData.workspaceId, loaderData.workspace]);

    useEffect(() => {
        if (!isCopied) return;

        const timer = window.setTimeout(() => setIsCopied(false), 1800);
        return () => window.clearTimeout(timer);
    }, [isCopied]);


    const handleWorkspaceUpdated = (updatedWorkspace: Workspace) => {
        setWorkspace(updatedWorkspace);
        setIsEditModalOpen(false);
        window.dispatchEvent(new Event(WORKSPACES_UPDATED_EVENT));
    };

    const handleDeleteWorkspace = async () => {
        if (!workspace) return;

        try {
            await api.delete(`/workspaces/${workspace.id}`);
            toast.success('Workspace deleted');
            window.dispatchEvent(new Event(WORKSPACES_UPDATED_EVENT));
            navigate('/');
        } catch (error: any) {
            toast.error(error?.response?.data?.message || 'Failed to delete workspace');
        }
    };

    const handleLeaveWorkspace = async () => {
        if (!workspace) return;

        try {
            await api.post(`/workspaces/${workspace.id}/leave`);
            toast.success('You left the workspace');
            window.dispatchEvent(new Event(WORKSPACES_UPDATED_EVENT));
            navigate('/');
        } catch (error: any) {
            toast.error(error?.response?.data?.message || 'Failed to leave workspace');
        }
    };

    if (!workspace) {
        return (
            <div className="flex h-full flex-col bg-white">
                <div className="px-6 py-4 border-b border-gray-200 flex items-center gap-2.5 text-sm font-semibold text-black">
                    <div className="flex items-center gap-1">
                        <Briefcase size={16} />
                        <span>Workspace</span>
                    </div>
                    <ChevronRight size={16} className="text-gray-400" />
                    <div className="flex items-center gap-1">
                        <Settings size={16} />
                        <span>Settings</span>
                    </div>
                </div>

                <div className="flex flex-1 items-center justify-center px-6 py-10 text-sm text-gray-500">
                    Workspace information is unavailable.
                </div>
            </div>
        );
    }

    const formattedCreatedAt = formatDateShort(workspace.createdAt);
    const projectsCount = workspace.projectsCount ?? 0;
    const membersCount = workspace.membersCount ?? 0;

    return (
        <div className="flex h-full flex-col bg-white">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center gap-2.5 text-sm font-semibold text-black">
                <div className="flex items-center gap-1 min-w-0">
                    <Briefcase size={16} />
                    <span className="truncate">{workspace.name}</span>
                </div>
                <ChevronRight size={16} className="text-gray-400" />
                <div className="flex items-center gap-1">
                    <Settings size={16} />
                    <span>Settings</span>
                </div>
            </div>

            {/* Content */}
            <div className="w-full flex-1 min-h-0 p-6 flex flex-col gap-4">
                <div className="w-full max-w-125 mx-auto flex flex-col gap-4">
                    {/* Workspace Information Section */}
                    <div>
                        <div className="flex items-center justify-between p-3">
                            <span className="font-semibold text-black text-base">Workspace information</span>
                            {canManageWorkspace && (
                                <button
                                    type="button"
                                    onClick={() => setIsEditModalOpen(true)}
                                    className="rounded-lg border border-gray-200 text-sm text-gray-500 hover:cursor-pointer px-3 py-1.5 transition-colors hover:text-black">
                                    <span className="flex items-center gap-2 font-semibold">
                                        <Pencil size={15} />
                                        <span>Edit</span>
                                    </span>
                                </button>
                            )}
                        </div>

                        <div className="border border-gray-200 rounded-lg px-4 py-3">
                            {/* Name */}
                            <div className="flex items-center justify-between py-3">
                                <p className="text-sm font-semibold text-black">Name</p>
                                <p className="text-sm text-black">{workspace.name}</p>
                            </div>

                            <div className="h-px bg-gray-200 my-2" />

                            {/* Description */}
                            <div className="flex items-center justify-between py-3">
                                <p className="text-sm font-semibold text-black">Description</p>
                                <p className="max-w-87.5 text-sm text-black">{workspace.description?.trim() ? workspace.description : 'No description provided yet'}</p>
                            </div>

                            <div className="h-px bg-gray-200 my-2" />

                            {/* Projects Count */}
                            <div className="flex items-center justify-between py-3">
                                <p className="text-sm font-semibold text-black">Projects</p>
                                <div className="flex items-center gap-1.5">
                                    <Hash size={15} className="text-black" />
                                    <p className="text-sm text-black">{projectsCount} {projectsCount === 1 ? 'project' : 'projects'}</p>
                                </div>
                            </div>


                            <div className="h-px bg-gray-200 my-2" />

                            {/* Members Count */}
                            <div className="flex items-center justify-between py-3">
                                <p className="text-sm font-semibold text-black">Members</p>
                                <div className="flex items-center gap-1.5">
                                    <UsersRound size={15} className="text-black" />
                                    <p className="text-sm text-black">{membersCount} {membersCount === 1 ? 'member' : 'members'}</p>
                                </div>
                            </div>

                            <div className="h-px bg-gray-200 my-2" />

                            {/* Created Date */}
                            <div className="flex items-center justify-between py-3">
                                <p className="text-sm font-semibold text-black">Created</p>
                                <p className="text-sm text-black">{formattedCreatedAt}</p>
                            </div>
                        </div>
                    </div>

                    {/* Members Section */}
                    {canManageWorkspace && (
                        <div>
                            <div className="p-3">
                                <span className="font-semibold text-black text-base">Members</span>
                            </div>

                            <div className="border border-gray-200 rounded-lg px-4 py-3">
                                <div className="flex items-center justify-between gap-4">
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-black">Manage members</p>
                                        <p className="mt-1 text-sm text-gray-600">
                                            You can manage members on Members page.
                                        </p>
                                    </div>

                                    <Link
                                        to={`/workspace/${workspace.id}/members`}
                                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 hover:cursor-pointer hover:text-black">
                                        <SquareArrowOutUpRight size={15} />
                                        <span>Members</span>
                                    </Link>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Danger Zone Section */}
                    <div>
                        <div className="p-3">
                            <span className="font-semibold text-black text-base">Danger zone</span>
                        </div>

                        <div className="border border-gray-200 rounded-lg px-4 py-3 mb-4">
                            {isOwner ? (
                                <div className="flex items-center justify-between gap-4">
                                    <div className="flex flex-col">
                                        <p className="text-sm font-semibold text-black">Delete workspace</p>
                                        <p className="max-w-70 text-sm text-gray-600 mt-1">
                                            Permanently remove the workspace and all of its data.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setIsDeleteModalOpen(true)}
                                        className="inline-flex shrink-0 items-center justify-center gap-2 text-sm border border-gray-200 rounded-lg px-4 py-1.5 font-medium text-gray-700 hover:bg-red-50 hover:text-red-600 hover:cursor-pointer transition-colors">
                                        <Trash size={15} />
                                        Delete
                                    </button>
                                </div>
                            ) : (
                                <div className="flex items-center justify-between gap-4">
                                    <div className="flex flex-col">
                                        <p className="text-sm font-semibold text-black">Leave workspace</p>
                                        <p className="max-w-70 text-sm text-gray-600 mt-1">
                                            You will lose access to this workspace and its projects.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setIsLeaveModalOpen(true)}
                                        className="inline-flex shrink-0 items-center justify-center gap-2 text-sm border border-gray-200 rounded-lg px-4 py-1.5 font-medium text-gray-700 hover:bg-gray-50 hover:cursor-pointer transition-colors">
                                        <DoorOpen size={15} />
                                        Leave
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <EditWorkspaceModal
                isOpen={isEditModalOpen}
                workspace={workspace}
                onClose={() => setIsEditModalOpen(false)}
                onUpdated={handleWorkspaceUpdated}
            />

            <DeleteWorkspaceModal
                isOpen={isDeleteModalOpen}
                workspaceName={workspace.name}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={handleDeleteWorkspace}
            />

            <LeaveWorkspaceModal
                isOpen={isLeaveModalOpen}
                workspaceName={workspace.name}
                onClose={() => setIsLeaveModalOpen(false)}
                onConfirm={handleLeaveWorkspace}
            />
        </div>
    );
};