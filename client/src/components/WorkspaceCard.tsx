import { useState } from 'react';
import { MoreHorizontal, UserRound, Hash, Trash2, Pencil, LogOut, ArrowRight, Briefcase } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { type Workspace } from '../types/domain';
import { WORKSPACES_UPDATED_EVENT } from '../constants/events';
import { useNavigate } from 'react-router-dom';

export const WorkspaceCard = ({ workspace, isOwner, onRefresh, onEdit }: { workspace: Workspace, isOwner: Boolean, onRefresh: () => void, onEdit: (workspace: Workspace) => void }) => {
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const navigate = useNavigate();

    const formattedDate = new Date(workspace.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric'
    });

    const handleDelete = async () => {
        if (!confirm('Are you sure you want to delete this workspace?')) return;
        try {
            await api.delete(`/workspaces/${workspace.id}`);
            toast.success('Workspace deleted');
            onRefresh();
            window.dispatchEvent(new Event(WORKSPACES_UPDATED_EVENT));
        } catch (error) {
            toast.error('Failed to delete workspace');
        }
    };

    const handleLeaveWorkspace = async () => {
        if (!confirm('Are you sure you want to leave this workspace?')) return;

        try {
            await api.post(`/workspaces/${workspace.id}/leave`);
            toast.success('You left the workspace');
            onRefresh();
            window.dispatchEvent(new Event(WORKSPACES_UPDATED_EVENT));
        } catch (error: any) {
            if (error?.response?.status === 404 || error?.response?.status === 405) {
                try {
                    await api.post(`/workspaces/leave/${workspace.id}`);
                    toast.success('You left the workspace');
                    onRefresh();
                    window.dispatchEvent(new Event(WORKSPACES_UPDATED_EVENT));
                    return;
                } catch (fallbackError) {
                    toast.error('Failed to leave workspace');
                    return;
                }
            }

            toast.error(error?.response?.data?.message || 'Failed to leave workspace');
        }
    };

    return (
        <div className="w-full bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col min-h-30 relative">
            <div className="flex justify-between mb-2">
                <div className="flex items-center gap-1.5">
                    <Briefcase size={15} />
                    <span className="font-semibold text-sm text-black">{workspace.name}</span>
                </div>

                <DropdownMenu.Root open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
                    <DropdownMenu.Trigger asChild>
                        <button
                            type="button"
                            className="p-1 text-gray-400 transition hover:cursor-pointer hover:text-black"
                            aria-label={`Workspace actions for ${workspace.name}`}>
                            <MoreHorizontal size={16} />
                        </button>
                    </DropdownMenu.Trigger>

                    <DropdownMenu.Portal>
                        <DropdownMenu.Content
                            align="end"
                            sideOffset={6}
                            className="z-20 w-36 rounded-lg border border-gray-200 bg-white p-1 shadow-lg">
                            {isOwner && (
                                <DropdownMenu.Item
                                    onSelect={() => {
                                        onEdit(workspace);
                                        setIsDropdownOpen(false);
                                    }}
                                    className="inline-flex w-full items-center gap-2 rounded-lg px-4 py-2 text-left text-sm text-gray-700 outline-none transition-colors hover:cursor-pointer focus:bg-gray-50">
                                    <Pencil size={15} /> Edit
                                </DropdownMenu.Item>
                            )}
                            {isOwner ? (
                                <DropdownMenu.Item
                                    onSelect={handleDelete}
                                    className="inline-flex w-full items-center gap-2 rounded-lg px-4 py-2 text-left text-sm text-red-600 outline-none transition-colors hover:cursor-pointer focus:bg-red-50">
                                    <Trash2 size={15} /> Delete
                                </DropdownMenu.Item>
                            ) : (
                                <DropdownMenu.Item
                                    onSelect={handleLeaveWorkspace}
                                    className="inline-flex w-full items-center gap-2 rounded-lg px-4 py-2 text-left text-sm text-red-600 outline-none transition-colors hover:cursor-pointer focus:bg-red-50">
                                    <LogOut size={15} /> Leave
                                </DropdownMenu.Item>
                            )}
                        </DropdownMenu.Content>
                    </DropdownMenu.Portal>
                </DropdownMenu.Root>
            </div>

            <p className="max-w-[90%] text-sm text-gray-500 line-clamp-2 mb-2 leading-relaxed">
                {workspace.description || "Workspace for team collaboration and project management."}
            </p>

            <div className="flex items-center gap-2.5 text-sm font-semibold text-black mb-1 mt-auto">
                <div className="flex items-center gap-1">
                    <UserRound size={15} className="text-black" />
                    <span>{workspace.membersCount}</span>
                </div>
                <div className="flex items-center gap-1">
                    <Hash size={15} className="text-black" />
                    <span>{workspace.projectCount}</span>
                </div>
            </div>

            <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">
                    {isOwner ? `Created ${formattedDate}` : `Joined ${formattedDate}`}
                </span>
                <button
                    onClick={() => navigate(`/workspace/${workspace.id}/dashboard`)}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-gray-600 hover:text-black hover:cursor-pointer transition-colors">
                    View <ArrowRight size={17} />
                </button>
            </div>
        </div>
    )
}