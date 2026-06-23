import api from '../api/axios';
import toast from 'react-hot-toast';
import { useEffect, useMemo, useState } from 'react';
import { useLoaderData, useNavigate } from 'react-router-dom';
import {
    ArrowDown,
    ArrowUp,
    Briefcase,
    ChevronRight,
    MoreHorizontal,
    Search,
    UserRoundPlus,
    UserRoundX,
    UsersRound,
    ShieldCheck,
    ShieldOff,
    ArrowRightLeft,
    DoorOpen,
    CircleDotDashed,
} from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
    InviteMemberModal,
    RemoveMemberModal,
    GrantRevokeAdminModal,
    TransferOwnershipModal,
    LeaveWorkspaceModal,
} from '../components/modals/workspace';
import { type WorkspaceMember, type WorkspaceMemberRole } from '../types/domain';
import { formatMonthDay } from '../utils/dateHelpers';

type SortKey = 'name' | 'email' | 'role' | 'joined';
type SortDirection = 'asc' | 'desc';

const roleLabelMap: Record<WorkspaceMemberRole, string> = {
    owner: 'Owner',
    admin: 'Admin',
    member: 'Member',
};

const sortValue = (member: WorkspaceMember, key: SortKey): string => {
    if (key === 'role') {
        return roleLabelMap[member.role];
    }

    if (key === 'joined') {
        return member.joinedAt || '';
    }

    if (key in member) {
        const val = member[key as keyof WorkspaceMember];
        return val !== undefined && val !== null ? String(val) : '';
    }

    return '';
};

const getMemberInitials = (name: string | null | undefined): string => {
    if (!name) return 'U';

    return (
        name
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((part: string) => part[0]?.toUpperCase())
            .join('') || 'U'
    );
};

type SortHeaderProps = {
    label: string;
    columnKey: SortKey;
    alignRight?: boolean;
    sortKey: SortKey;
    sortDirection: SortDirection;
    hoveredHeaderKey: SortKey | null;
    onHover: (key: SortKey | null) => void;
    onClick: (key: SortKey) => void;
};

const SortHeader = ({
    label,
    columnKey,
    alignRight = false,
    sortKey,
    sortDirection,
    hoveredHeaderKey,
    onHover,
    onClick,
}: SortHeaderProps) => {
    const renderSortIcon = () => {
        if (sortKey !== columnKey) {
            return <ArrowDown size={14} className="text-gray-400" />;
        }

        return sortDirection === 'asc' ? (
            <ArrowDown size={14} className="text-black" />
        ) : (
            <ArrowUp size={14} className="text-black" />
        );
    };

    return (
        <button
            type="button"
            onMouseEnter={() => onHover(columnKey)}
            onMouseLeave={() => onHover(null)}
            onClick={() => onClick(columnKey)}
            className={`inline-flex items-center gap-1.5 font-medium text-left hover:text-black hover:cursor-pointer ${alignRight ? 'justify-end' : ''}`}
        >
            <span>{label}</span>
            {(hoveredHeaderKey === columnKey || sortKey === columnKey) && renderSortIcon()}
        </button>
    );
};

export const MembersPage = () => {
    const loaderData = useLoaderData();
    const workspaceId = loaderData.workspaceId;

    const storedUserRaw = localStorage.getItem('user');
    const storedUser = storedUserRaw ? JSON.parse(storedUserRaw) : null;
    const currentUserId = Number(storedUser?.id) || 0;

    const workspaceName = loaderData.workspaceName;
    const [members, setMembers] = useState<WorkspaceMember[]>(loaderData.members);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortKey, setSortKey] = useState<SortKey>('name');
    const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
    const [isRemoveModalOpen, setIsRemoveModalOpen] = useState(false);
    const [openMemberMenuId, setOpenMemberMenuId] = useState<number | null>(null);
    const [removingMember, setRemovingMember] = useState<WorkspaceMember | null>(null);
    const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
    const [adminAction, setAdminAction] = useState<'grant' | 'revoke' | null>(null);
    const [adminTargetMember, setAdminTargetMember] = useState<WorkspaceMember | null>(null);

    const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
    const [transferTargetMember, setTransferTargetMember] = useState<WorkspaceMember | null>(null);
    const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
    const [hoveredHeaderKey, setHoveredHeaderKey] = useState<SortKey | null>(null);

    useEffect(() => {
        setMembers(loaderData.members);
        setOpenMemberMenuId(null);
        setIsRemoveModalOpen(false);
        setRemovingMember(null);
    }, [loaderData.workspaceId, loaderData.members]);

    const currentMember = useMemo(
        () => members.find((member) => member.id === currentUserId),
        [members, currentUserId]
    );

    const canManageMembers = currentMember?.role === 'owner' || currentMember?.role === 'admin';

    const visibleMembers = useMemo(() => {
        const normalizedQuery = searchTerm.trim().toLowerCase();

        const filteredMembers = members.filter((member) => {
            if (!normalizedQuery) return true;

            const searchableText = [member.name, member.email, roleLabelMap[member.role]]
                .join(' ')
                .toLowerCase();

            return searchableText.includes(normalizedQuery);
        });

        return filteredMembers.sort((left, right) => {
            const leftValue = sortValue(left, sortKey).toLowerCase();
            const rightValue = sortValue(right, sortKey).toLowerCase();

            if (leftValue < rightValue) return sortDirection === 'asc' ? -1 : 1;
            if (leftValue > rightValue) return sortDirection === 'asc' ? 1 : -1;
            return left.name.localeCompare(right.name);
        });
    }, [members, searchTerm, sortKey, sortDirection]);

    const toggleSort = (nextSortKey: SortKey) => {
        if (sortKey === nextSortKey) {
            setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'));
            return;
        }

        setSortKey(nextSortKey);
        setSortDirection('asc');
    };

    const handleOpenRemoveMemberModal = (member: WorkspaceMember) => {
        setRemovingMember(member);
        setIsRemoveModalOpen(true);
        setOpenMemberMenuId(null);
    };

    const handleOpenAdminModal = (member: WorkspaceMember, action: 'grant' | 'revoke') => {
        setAdminTargetMember(member);
        setAdminAction(action);
        setIsAdminModalOpen(true);
        setOpenMemberMenuId(null);
    };

    const handleOpenTransferModal = (member: WorkspaceMember) => {
        setTransferTargetMember(member);
        setIsTransferModalOpen(true);
        setOpenMemberMenuId(null);
    };

    const handleCloseRemoveMemberModal = () => {
        setIsRemoveModalOpen(false);
        setRemovingMember(null);
    };

    const handleRemoveMemberConfirm = async () => {
        if (!workspaceId || !removingMember) return;
        await api.delete(`/workspaces/${workspaceId}/members/${removingMember.id}`);
        setMembers((current) => current.filter((existing) => existing.id !== removingMember.id));
        setOpenMemberMenuId(null);
        handleCloseRemoveMemberModal();
    };

    const handleAdminChangeConfirm = async () => {
        if (!workspaceId || !adminTargetMember || !adminAction) return;
        const nextRole: WorkspaceMemberRole = adminAction === 'grant' ? 'admin' : 'member';
        await api.patch(`/workspaces/${workspaceId}/members/${adminTargetMember.id}/role`, {
            role: nextRole,
        });
        setMembers((current) =>
            current.map((m) => (m.id === adminTargetMember.id ? { ...m, role: nextRole } : m))
        );
    };

    const handleTransferConfirm = async () => {
        if (!workspaceId || !transferTargetMember) return;
        await api.post(`/workspaces/${workspaceId}/transfer-ownership`, {
            newOwnerUserId: transferTargetMember.id,
        });
        const response = await api.get(`/workspaces/${workspaceId}/members`);
        setMembers(response.data?.users ?? []);
    };

    const navigate = useNavigate();

    const handleLeaveWorkspace = () => {
        if (!workspaceId) return;

        if (currentMember?.role === 'owner') {
            toast.error('Transfer ownership before leaving your own workspace.');
            setOpenMemberMenuId(null);
            return;
        }

        setIsLeaveModalOpen(true);
        setOpenMemberMenuId(null);
    };

    const handleLeaveWorkspaceConfirm = async () => {
        if (!workspaceId) return;
        await api.post(`/workspaces/${workspaceId}/leave`);
        navigate('/');
    };

    const membersGridColumns =
        'grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_30px] md:grid-cols-[minmax(0,1.6fr)_minmax(0,2fr)_minmax(0,1fr)_30px] lg:grid-cols-[minmax(0,1.6fr)_minmax(0,2fr)_minmax(0,1fr)_minmax(0,0.9fr)_30px]';

    return (
        <div className="flex h-full flex-col bg-white">
            <div className="flex items-center gap-2.5 border-b border-gray-200 px-6 py-4 text-sm">
                <div className="flex items-center gap-1 font-semibold text-black">
                    <Briefcase size={16} />
                    <span>{workspaceName}</span>
                </div>
                <ChevronRight size={16} className="text-gray-400" />
                <div className="flex items-center gap-1 font-semibold text-black">
                    <UsersRound size={16} />
                    <span>Members</span>
                </div>
            </div>

            <div className="flex-1 bg-white px-6 py-6">
                <div className="mx-auto flex max-w-6xl flex-col gap-4">
                    <div className="flex flex-col gap-3 rounded-xl bg-white lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setIsInviteModalOpen(true)}
                                className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-black hover:bg-gray-50 hover:cursor-pointer transition-colors"
                            >
                                <UserRoundPlus size={15} />
                                Invite members
                            </button>
                        </div>

                        <div className="relative w-full lg:max-w-sm">
                            <Search
                                size={15}
                                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                            />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(event) => setSearchTerm(event.target.value)}
                                placeholder="Search members"
                                className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-gray-400"
                            />
                        </div>
                    </div>

                    <div className="overflow-hidden rounded-lg bg-white">
                        <div className="overflow-x-auto min-h-150">
                            <div className="min-w-full text-sm">
                                <div
                                    className={`grid items-center gap-0 border border-gray-200 rounded-lg px-3 py-2 lg:px-6 lg:py-3 text-[#5B5B5B] ${membersGridColumns}`}
                                >
                                    <div>
                                        <SortHeader
                                            label="Name"
                                            columnKey="name"
                                            sortKey={sortKey}
                                            sortDirection={sortDirection}
                                            hoveredHeaderKey={hoveredHeaderKey}
                                            onHover={setHoveredHeaderKey}
                                            onClick={toggleSort}
                                        />
                                    </div>
                                    <div className="hidden md:block">
                                        <SortHeader
                                            label="Email"
                                            columnKey="email"
                                            sortKey={sortKey}
                                            sortDirection={sortDirection}
                                            hoveredHeaderKey={hoveredHeaderKey}
                                            onHover={setHoveredHeaderKey}
                                            onClick={toggleSort}
                                        />
                                    </div>
                                    <div>
                                        <SortHeader
                                            label="Role"
                                            columnKey="role"
                                            sortKey={sortKey}
                                            sortDirection={sortDirection}
                                            hoveredHeaderKey={hoveredHeaderKey}
                                            onHover={setHoveredHeaderKey}
                                            onClick={toggleSort}
                                        />
                                    </div>
                                    <div className="hidden lg:block">
                                        <SortHeader
                                            label="Joined"
                                            columnKey="joined"
                                            sortKey={sortKey}
                                            sortDirection={sortDirection}
                                            hoveredHeaderKey={hoveredHeaderKey}
                                            onHover={setHoveredHeaderKey}
                                            onClick={toggleSort}
                                        />
                                    </div>
                                </div>

                                <div className="border border-gray-200 rounded-lg mt-2.5">
                                    {visibleMembers.length === 0 ? (
                                        <div className="px-4 py-12 text-center text-gray-400">
                                            No members found
                                        </div>
                                    ) : (
                                        visibleMembers.map((member) => {
                                            const isCurrentUser = member.id === currentUserId;
                                            const isOwnerMember =
                                                member.role === 'owner' || member.isOwner;
                                            const canManageTargetMember =
                                                canManageMembers &&
                                                !isOwnerMember &&
                                                !isCurrentUser;
                                            const canTransferOwnership =
                                                currentMember?.role === 'owner' &&
                                                !isOwnerMember &&
                                                !isCurrentUser;
                                            const initials = getMemberInitials(member.name);

                                            return (
                                                <div
                                                    key={member.id}
                                                    className={`group grid items-center gap-0 border-b border-gray-100 px-3 py-2 lg:px-6 lg:py-4 ${membersGridColumns}`}
                                                >
                                                    <div className="flex min-w-0 items-center gap-3">
                                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-200 text-[13px] font-semibold text-gray-800">
                                                            {initials}
                                                        </div>
                                                        <div className="min-w-0 font-semibold text-black">
                                                            <span className="block truncate">
                                                                {member.name}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="hidden md:block min-w-0 text-gray-600">
                                                        <span className="block truncate">
                                                            {member.email}
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <span className="text-sm font-medium text-black">
                                                            {roleLabelMap[member.role]}
                                                        </span>
                                                    </div>
                                                    <div className="hidden lg:block min-w-0 text-gray-600">
                                                        <span className="block">
                                                            {formatMonthDay(member.joinedAt ?? '')}
                                                        </span>
                                                    </div>
                                                    <div className="text-right">
                                                        <DropdownMenu.Root
                                                            open={openMemberMenuId === member.id}
                                                            onOpenChange={(open) =>
                                                                setOpenMemberMenuId(
                                                                    open ? member.id : null
                                                                )
                                                            }
                                                        >
                                                            <DropdownMenu.Trigger asChild>
                                                                <button
                                                                    type="button"
                                                                    className="inline-flex items-center rounded p-1 text-gray-500 opacity-100 transition hover:cursor-pointer hover:bg-gray-100 hover:text-black md:opacity-0 md:group-hover:opacity-100 data-[state=open]:opacity-100"
                                                                    aria-label={`Member actions for ${member.name}`}
                                                                >
                                                                    <MoreHorizontal size={16} />
                                                                </button>
                                                            </DropdownMenu.Trigger>

                                                            <DropdownMenu.Portal>
                                                                <DropdownMenu.Content
                                                                    align="end"
                                                                    sideOffset={6}
                                                                    className="z-20 w-44 rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
                                                                >
                                                                    <DropdownMenu.Item
                                                                        onSelect={() =>
                                                                            navigate(
                                                                                `/workspace/${workspaceId}/members/${member.id}/tasks`
                                                                            )
                                                                        }
                                                                        className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm outline-none hover:cursor-pointer focus:bg-gray-50"
                                                                    >
                                                                        <CircleDotDashed
                                                                            size={14}
                                                                        />
                                                                        View tasks
                                                                    </DropdownMenu.Item>

                                                                    {(isCurrentUser ||
                                                                        canManageTargetMember) && (
                                                                        <DropdownMenu.Separator className="my-1 h-px bg-gray-200" />
                                                                    )}

                                                                    {isCurrentUser && (
                                                                        <DropdownMenu.Item
                                                                            onSelect={() =>
                                                                                handleLeaveWorkspace()
                                                                            }
                                                                            className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 outline-none hover:cursor-pointer focus:bg-red-50"
                                                                        >
                                                                            <DoorOpen size={14} />
                                                                            Leave workspace
                                                                        </DropdownMenu.Item>
                                                                    )}

                                                                    {!isCurrentUser &&
                                                                        canManageTargetMember && (
                                                                            <>
                                                                                {currentMember?.role ===
                                                                                    'owner' && (
                                                                                    <>
                                                                                        {member.role !==
                                                                                        'admin' ? (
                                                                                            <DropdownMenu.Item
                                                                                                onSelect={() =>
                                                                                                    handleOpenAdminModal(
                                                                                                        member,
                                                                                                        'grant'
                                                                                                    )
                                                                                                }
                                                                                                className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm outline-none hover:cursor-pointer focus:bg-gray-50"
                                                                                            >
                                                                                                <ShieldCheck
                                                                                                    size={
                                                                                                        14
                                                                                                    }
                                                                                                />
                                                                                                Make
                                                                                                admin
                                                                                            </DropdownMenu.Item>
                                                                                        ) : (
                                                                                            <DropdownMenu.Item
                                                                                                onSelect={() =>
                                                                                                    handleOpenAdminModal(
                                                                                                        member,
                                                                                                        'revoke'
                                                                                                    )
                                                                                                }
                                                                                                className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm outline-none hover:cursor-pointer focus:bg-gray-50"
                                                                                            >
                                                                                                <ShieldOff
                                                                                                    size={
                                                                                                        14
                                                                                                    }
                                                                                                />
                                                                                                Revoke
                                                                                                admin
                                                                                            </DropdownMenu.Item>
                                                                                        )}
                                                                                    </>
                                                                                )}

                                                                                {canTransferOwnership && (
                                                                                    <DropdownMenu.Item
                                                                                        onSelect={() =>
                                                                                            handleOpenTransferModal(
                                                                                                member
                                                                                            )
                                                                                        }
                                                                                        className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm outline-none hover:cursor-pointer focus:bg-gray-50"
                                                                                    >
                                                                                        <ArrowRightLeft
                                                                                            size={
                                                                                                14
                                                                                            }
                                                                                        />
                                                                                        Transfer
                                                                                        ownership
                                                                                    </DropdownMenu.Item>
                                                                                )}

                                                                                <DropdownMenu.Item
                                                                                    onSelect={() =>
                                                                                        handleOpenRemoveMemberModal(
                                                                                            member
                                                                                        )
                                                                                    }
                                                                                    className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 outline-none hover:cursor-pointer focus:bg-red-50"
                                                                                >
                                                                                    <UserRoundX
                                                                                        size={14}
                                                                                    />
                                                                                    Remove member
                                                                                </DropdownMenu.Item>
                                                                            </>
                                                                        )}
                                                                </DropdownMenu.Content>
                                                            </DropdownMenu.Portal>
                                                        </DropdownMenu.Root>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <InviteMemberModal
                isOpen={isInviteModalOpen}
                onClose={() => setIsInviteModalOpen(false)}
                workspaceId={workspaceId ? Number(workspaceId) : null}
                workspaceName={workspaceName}
            />

            <RemoveMemberModal
                isOpen={isRemoveModalOpen}
                memberName={removingMember?.name ?? ''}
                workspaceName={workspaceName}
                onClose={handleCloseRemoveMemberModal}
                onConfirm={handleRemoveMemberConfirm}
            />
            <GrantRevokeAdminModal
                isOpen={isAdminModalOpen}
                memberName={adminTargetMember?.name ?? ''}
                workspaceName={workspaceName}
                action={adminAction ?? 'grant'}
                onClose={() => {
                    setIsAdminModalOpen(false);
                    setAdminTargetMember(null);
                    setAdminAction(null);
                }}
                onConfirm={handleAdminChangeConfirm}
            />

            <TransferOwnershipModal
                isOpen={isTransferModalOpen}
                memberName={transferTargetMember?.name ?? ''}
                workspaceName={workspaceName}
                onClose={() => {
                    setIsTransferModalOpen(false);
                    setTransferTargetMember(null);
                }}
                onConfirm={handleTransferConfirm}
            />

            <LeaveWorkspaceModal
                isOpen={isLeaveModalOpen}
                workspaceName={workspaceName}
                onClose={() => setIsLeaveModalOpen(false)}
                onConfirm={handleLeaveWorkspaceConfirm}
            />
        </div>
    );
};
