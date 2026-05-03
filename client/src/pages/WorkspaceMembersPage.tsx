import { useEffect, useMemo, useState } from 'react';
import {
    ArrowDown, ArrowUp, ArrowUpDown, Briefcase, ChevronRight, MoreHorizontal, Search, UserRoundPlus, UserRoundMinus, UsersRound
} from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { type LoaderFunctionArgs, useLoaderData } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { InvitePeopleModal } from '../components/modals/workspace';
import { type WorkspaceMember, type WorkspaceMemberRole } from '../types/domain';

type SortKey = 'name' | 'email' | 'jobTitle' | 'role';
type SortDirection = 'asc' | 'desc';

type WorkspaceMembersResponse = {
    count: number;
    users: WorkspaceMember[];
};

type WorkspaceMembersLoaderData = {
    workspaceId: string;
    workspaceName: string;
    members: WorkspaceMember[];
};

export const workspaceMembersLoader = async ({ params }: LoaderFunctionArgs): Promise<WorkspaceMembersLoaderData> => {
    const workspaceId = params.workspaceId ?? '';

    if (!workspaceId) {
        return {
            workspaceId: '',
            workspaceName: 'Workspace',
            members: [],
        };
    }

    try {
        const [workspaceResponse, membersResponse] = await Promise.all([
            api.get(`/workspaces/${workspaceId}`),
            api.get<WorkspaceMembersResponse>(`/workspaces/${workspaceId}/members`),
        ]);

        return {
            workspaceId,
            workspaceName: workspaceResponse.data?.workspace?.name ?? 'Workspace',
            members: membersResponse.data?.users ?? [],
        };
    } catch {
        return {
            workspaceId,
            workspaceName: 'Workspace',
            members: [],
        };
    }
};

const roleLabelMap: Record<WorkspaceMemberRole, string> = {
    owner: 'Owner',
    admin: 'Admin',
    member: 'Member',
};

const sortValue = (member: WorkspaceMember, key: SortKey) => {
    if (key === 'role') {
        return roleLabelMap[member.role];
    }

    return member[key] || '';
};

export const WorkspaceMembersPage = () => {
    const loaderData = useLoaderData() as WorkspaceMembersLoaderData;
    const workspaceId = loaderData.workspaceId;

    const storedUserRaw = localStorage.getItem('user');
    const storedUser = storedUserRaw ? JSON.parse(storedUserRaw) : null;
    const currentUserId = Number(storedUser?.id) || 0;

    const workspaceName = loaderData.workspaceName;
    const [members, setMembers] = useState<WorkspaceMember[]>(loaderData.members);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortKey, setSortKey] = useState<SortKey>('name');
    const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
    const [selectedMemberIds, setSelectedMemberIds] = useState<number[]>([]);
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
    const [openMemberMenuId, setOpenMemberMenuId] = useState<number | null>(null);
    const [hoveredHeaderKey, setHoveredHeaderKey] = useState<SortKey | null>(null);

    useEffect(() => {
        setMembers(loaderData.members);
        setSelectedMemberIds([]);
        setOpenMemberMenuId(null);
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

            const searchableText = [member.name, member.email, member.jobTitle, roleLabelMap[member.role]]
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

    const selectedVisibleMembers = useMemo(
        () => visibleMembers.filter((member) => selectedMemberIds.includes(member.id)),
        [visibleMembers, selectedMemberIds]
    );

    const allVisibleSelected = visibleMembers.length > 0 && selectedVisibleMembers.length === visibleMembers.length;

    const toggleSort = (nextSortKey: SortKey) => {
        if (sortKey === nextSortKey) {
            setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'));
            return;
        }

        setSortKey(nextSortKey);
        setSortDirection('asc');
    };

    const handleSelectAll = () => {
        if (allVisibleSelected) {
            setSelectedMemberIds((current) => current.filter((memberId) => !visibleMembers.some((member) => member.id === memberId)));
            return;
        }

        setSelectedMemberIds((current) => Array.from(new Set([...current, ...visibleMembers.map((member) => member.id)])));
    };

    const handleToggleMemberSelection = (memberId: number) => {
        setSelectedMemberIds((current) =>
            current.includes(memberId) ? current.filter((id) => id !== memberId) : [...current, memberId]
        );
    };

    const handleRemoveMember = async (member: WorkspaceMember) => {
        if (!workspaceId) return;

        if (!confirm(`Remove ${member.name} from this workspace?`)) {
            return;
        }

        try {
            await api.delete(`/workspaces/${workspaceId}/members/${member.id}`);
            setMembers((current) => current.filter((existing) => existing.id !== member.id));
            setSelectedMemberIds((current) => current.filter((id) => id !== member.id));
            toast.success('Member removed');
            setOpenMemberMenuId(null);
        } catch (error: any) {
            toast.error(error?.response?.data?.message || 'Failed to remove member');
        }
    };

    const renderSortIcon = (columnKey: SortKey) => {
        if (sortKey !== columnKey) {
            return <ArrowUpDown size={12} className="text-gray-400" />;
        }

        return sortDirection === 'asc' ? (
            <ArrowUp size={12} className="text-black" />
        ) : (
            <ArrowDown size={12} className="text-black" />
        );
    };

    const SortHeader = ({ label, columnKey, alignRight = false }: { label: string; columnKey: SortKey; alignRight?: boolean }) => (
        <button
            type="button"
            onMouseEnter={() => setHoveredHeaderKey(columnKey)}
            onMouseLeave={() => setHoveredHeaderKey(null)}
            onClick={() => toggleSort(columnKey)}
            className={`inline-flex items-center gap-1.5 font-medium text-left hover:text-black hover:cursor-pointer ${alignRight ? 'justify-end' : ''}`}>
            <span>{label}</span>
            {(hoveredHeaderKey === columnKey || sortKey === columnKey) && renderSortIcon(columnKey)}
        </button>
    );

    const membersGridColumns = 'grid-cols-[40px_minmax(0,1.5fr)_minmax(0,1.6fr)_minmax(0,1.45fr)_minmax(0,1fr)_30px]';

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
                                className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-black hover:bg-gray-50 hover:cursor-pointer transition-colors">
                                <UserRoundPlus size={15} />
                                Invite members
                            </button>
                            {canManageMembers && (
                                <button
                                    type="button"
                                    disabled
                                    className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-400 cursor-not-allowed transition-colors"
                                    title="Bulk delete is not available yet">
                                    <UserRoundMinus size={15} />
                                    Delete members
                                </button>
                            )}
                        </div>

                        <div className="relative w-full lg:max-w-sm">
                            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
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
                                <div className={`grid items-center gap-0 border border-gray-200 rounded-lg px-3 py-2 lg:px-6 lg:py-4 text-[#5B5B5B] ${membersGridColumns}`}>
                                    <div>
                                        <input
                                            type="checkbox"
                                            checked={allVisibleSelected}
                                            onChange={handleSelectAll}
                                            className="h-4 w-4 rounded-md border-gray-300 text-black focus:ring-black"
                                            aria-label="Select all members"
                                        />
                                    </div>
                                    <div>
                                        <SortHeader label="Full name" columnKey="name" />
                                    </div>
                                    <div>
                                        <SortHeader label="Email address" columnKey="email" />
                                    </div>
                                    <div>
                                        <SortHeader label="Job title" columnKey="jobTitle" />
                                    </div>
                                    <div>
                                        <SortHeader label="Role" columnKey="role" />
                                    </div>
                                </div>

                                <div className="border border-gray-200 rounded-lg mt-2.5">
                                    {visibleMembers.length === 0 ? (
                                        <div className="px-4 py-12 text-center text-gray-400">No members found</div>
                                    ) : (
                                        visibleMembers.map((member) => {
                                            const isSelected = selectedMemberIds.includes(member.id);
                                            const isCurrentUser = member.id === currentUserId;
                                            const canOpenMenu = canManageMembers && !member.isOwner && !isCurrentUser;

                                            return (
                                                <div
                                                    key={member.id}
                                                    className={`grid items-center gap-0 border-b border-gray-100 px-3 py-2 lg:px-6 lg:py-4 ${membersGridColumns}`}>
                                                    <div>
                                                        <input
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            onChange={() => handleToggleMemberSelection(member.id)}
                                                            className="h-4 w-4 rounded border-gray-300 text-black focus:ring-black"
                                                            aria-label={`Select ${member.name}`}
                                                        />
                                                    </div>
                                                    <div className="font-semibold text-black">{member.name}</div>
                                                    <div className="min-w-0 text-gray-600">
                                                        <span className="block truncate">{member.email}</span>
                                                    </div>
                                                    <div className="text-gray-600">{member.jobTitle}</div>
                                                    <div>
                                                        <span className="text-sm font-medium text-black">{roleLabelMap[member.role]}</span>
                                                    </div>
                                                    <div className="text-right">
                                                        <DropdownMenu.Root
                                                            open={openMemberMenuId === member.id}
                                                            onOpenChange={(open) => setOpenMemberMenuId(open ? member.id : null)}>
                                                            <DropdownMenu.Trigger asChild>
                                                                <button
                                                                    type="button"
                                                                    disabled={!canOpenMenu}
                                                                    className={`inline-flex items-center rounded-lg p-2 transition-colors ${
                                                                        canOpenMenu
                                                                            ? 'text-gray-500 hover:bg-gray-100 hover:text-black hover:cursor-pointer'
                                                                            : 'cursor-not-allowed text-gray-300'
                                                                    }`}
                                                                    aria-label={`Member actions for ${member.name}`}>
                                                                    <MoreHorizontal size={16} />
                                                                </button>
                                                            </DropdownMenu.Trigger>

                                                            <DropdownMenu.Portal>
                                                                <DropdownMenu.Content
                                                                    align="end"
                                                                    sideOffset={6}
                                                                    className="z-20 w-44 rounded-lg border border-gray-200 bg-white p-1 shadow-lg">
                                                                    <DropdownMenu.Item
                                                                        onSelect={() => handleRemoveMember(member)}
                                                                        className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 outline-none hover:cursor-pointer focus:bg-red-50">
                                                                        <UserRoundMinus size={14} />
                                                                        Remove member
                                                                    </DropdownMenu.Item>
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

            <InvitePeopleModal
                isOpen={isInviteModalOpen}
                onClose={() => setIsInviteModalOpen(false)}
                workspaceId={workspaceId ? Number(workspaceId) : null}
                workspaceName={workspaceName}
            />
        </div>
    );
};