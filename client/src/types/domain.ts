export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'canceled';

export type TaskPriority = 'none' | 'low' | 'medium' | 'high';

export type WorkspaceMemberRole = 'owner' | 'admin' | 'member';

export interface Task {
    id: number;
    title: string;
    description: string | null;
    status: TaskStatus;
    priority: TaskPriority;
    createdAt: string;
    dueDate?: string;
    assigneeId: number | null;
    assigneeName?: string | null;
    projectKeyPrefix?: string;
    taskNumber?: number;
    startedAt: string | null;
    resolvedAt: string | null;
    completedById: number | null;
}

export interface Workspace {
    id: number;
    name: string;
    description: string;
    ownerId: number;
    inviteToken: string;
    createdAt: string;
    membersCount: number;
    projectCount: number;
}

export interface WorkspaceMember {
    id: number;
    name: string;
    email: string;
    jobTitle: string;
    role: WorkspaceMemberRole;
    isOwner: boolean;
}

export interface WorkspaceOption {
    id: number;
    name: string;
}

export interface Project {
    id: number;
    name: string;
    workspaceId: number;
    keyPrefix?: string;
}