import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    MoreHorizontal,
    UsersRound,
    Hash,
    Trash,
    Pencil,
    DoorOpen,
    ArrowRight,
    Briefcase,
} from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';

import { useWorkspaceActions } from '../hooks/useWorkspaceActions';

import { DeleteWorkspaceModal } from './modals/workspace/DeleteWorkspaceModal';
import { LeaveWorkspaceModal } from './modals/workspace/LeaveWorkspaceModal';

import { type Workspace } from '../types/domain';

export const WorkspaceCard = ({
    workspace,
    isOwner,
    onRefresh,
    onEdit,
}: {
    workspace: Workspace;
    isOwner: boolean;
    onRefresh: () => void;
    onEdit: (workspace: Workspace) => void;
}) => {
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
    const navigate = useNavigate();

    const { deleteWorkspace, leaveWorkspace } = useWorkspaceActions({ workspace, onRefresh });

    const formattedDate = new Date(workspace.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
    });

    const handleDeleteClick = () => {
        setIsDeleteModalOpen(true);
        setIsDropdownOpen(false);
    };

    const handleLeaveClick = () => {
        setIsLeaveModalOpen(true);
        setIsDropdownOpen(false);
    };

    return (
        <div className="w-full bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col relative">
            <div className="flex justify-between mb-2">
                <div className="flex items-center gap-1.5 min-w-0">
                    <Briefcase size={15} className="shrink-0" />
                    <span className="min-w-0 max-w-[90%] font-semibold text-sm line-clamp-2 text-black truncate">
                        {workspace.name}
                    </span>
                </div>

                <DropdownMenu.Root open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
                    <DropdownMenu.Trigger asChild>
                        <button
                            type="button"
                            className="p-1 text-gray-400 transition hover:cursor-pointer hover:text-black"
                            aria-label={`Workspace actions for ${workspace.name}`}
                        >
                            <MoreHorizontal size={15} />
                        </button>
                    </DropdownMenu.Trigger>

                    <DropdownMenu.Portal>
                        <DropdownMenu.Content
                            align="end"
                            sideOffset={6}
                            className="z-20 w-36 rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
                        >
                            {isOwner && (
                                <DropdownMenu.Item
                                    onSelect={() => {
                                        onEdit(workspace);
                                        setIsDropdownOpen(false);
                                    }}
                                    className="inline-flex w-full items-center gap-2 rounded-lg px-4 py-2 text-left text-sm text-gray-700 outline-none transition-colors hover:cursor-pointer focus:bg-gray-50"
                                >
                                    <Pencil size={15} /> Edit
                                </DropdownMenu.Item>
                            )}
                            {isOwner ? (
                                <DropdownMenu.Item
                                    onSelect={handleDeleteClick}
                                    className="inline-flex w-full items-center gap-2 rounded-lg px-4 py-2 text-left text-sm text-red-600 outline-none transition-colors hover:cursor-pointer focus:bg-red-50"
                                >
                                    <Trash size={15} /> Delete
                                </DropdownMenu.Item>
                            ) : (
                                <DropdownMenu.Item
                                    onSelect={handleLeaveClick}
                                    className="inline-flex w-full items-center gap-2 rounded-lg px-4 py-2 text-left text-sm text-red-600 outline-none transition-colors hover:cursor-pointer focus:bg-red-50"
                                >
                                    <DoorOpen size={15} /> Leave
                                </DropdownMenu.Item>
                            )}
                        </DropdownMenu.Content>
                    </DropdownMenu.Portal>
                </DropdownMenu.Root>
            </div>

            <p className="max-w-full text-sm text-gray-500 line-clamp-2 mb-2 leading-relaxed">
                {workspace.description
                    ? workspace.description
                    : 'No workspace description provided yet'}
            </p>

            <div className="flex items-center gap-2.5 text-sm font-semibold text-black mb-2">
                <div className="flex items-center gap-1.5">
                    <UsersRound size={15} className="text-black" />
                    <span>
                        {workspace.membersCount}{' '}
                        {workspace.membersCount === 1 ? 'member' : 'members'}
                    </span>
                </div>

                <div className="flex items-center gap-1.5">
                    <Hash size={15} className="text-black" />
                    <span>
                        {workspace.projectsCount}{' '}
                        {workspace.projectsCount === 1 ? 'project' : 'projects'}
                    </span>
                </div>
            </div>

            <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">
                    {isOwner ? `Created ${formattedDate}` : `Joined ${formattedDate}`}
                </span>
                <button
                    onClick={() => navigate(`/workspace/${workspace.id}/dashboard`)}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-gray-600 hover:text-black hover:cursor-pointer transition-colors"
                >
                    View <ArrowRight size={15} />
                </button>
            </div>

            <DeleteWorkspaceModal
                isOpen={isDeleteModalOpen}
                workspaceName={workspace.name}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={deleteWorkspace}
            />

            <LeaveWorkspaceModal
                isOpen={isLeaveModalOpen}
                workspaceName={workspace.name}
                onClose={() => setIsLeaveModalOpen(false)}
                onConfirm={leaveWorkspace}
            />
        </div>
    );
};
