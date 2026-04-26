import { useEffect, useState, useRef } from 'react';
import { MoreHorizontal, UserRound, Hash, Trash2, Pencil, LogOut, ArrowRight, Briefcase } from 'lucide-react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { type Workspace } from '../types/domain';
import { WORKSPACES_UPDATED_EVENT } from '../constants/events';
import { useNavigate } from 'react-router-dom';

export const WorkspaceCard = ({ workspace, isOwner, onRefresh, onEdit }: { workspace: Workspace, isOwner: Boolean, onRefresh: () => void, onEdit: (workspace: Workspace) => void }) => {
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();

    const formattedDate = new Date(workspace.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric'
    });

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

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

                <div ref={dropdownRef}>
                    <button
                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                        className="text-gray-400 hover:text-black hover:cursor-pointer transition p-1">
                        <MoreHorizontal size={16} />
                    </button>

                    {isDropdownOpen && (
                        <div className="absolute right-4 top-10 bg-white border border-gray-200 shadow-lg rounded-lg w-36 p-1 z-20">
                            {isOwner && (
                                <button
                                    onClick={() => {
                                        onEdit(workspace);
                                        setIsDropdownOpen(false);
                                    }}
                                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 text-gray-700 hover:rounded-lg hover:cursor-pointer inline-flex items-center gap-2">
                                    <Pencil size={15} /> Edit
                                </button>
                            )}
                            {isOwner ? (
                                <button
                                    onClick={handleDelete}
                                    className="w-full text-left px-4 py-2 text-sm hover:bg-red-50 text-red-600 hover:rounded-lg hover:cursor-pointer inline-flex items-center gap-2">
                                    <Trash2 size={15} /> Delete
                                </button>
                            ) : (
                                <button
                                    onClick={handleLeaveWorkspace}
                                    className="w-full text-left px-4 py-2 text-sm hover:bg-red-50 text-red-600 hover:rounded-lg hover:cursor-pointer inline-flex items-center gap-2">
                                    <LogOut size={15} /> Leave
                                </button>
                            )}
                        </div>
                    )}
                </div>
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