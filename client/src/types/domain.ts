export type TaskStatus = 'todo' | 'in_progress' | 'done';

export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
    id: number;
    title: string;
    description: string | null;
    status: TaskStatus;
    priority: TaskPriority;
    createdAt: string;
    dueDate?: string;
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

export interface WorkspaceOption {
    id: number;
    name: string;
}

export interface Project {
    id: number;
    name: string;
    workspaceId: number;
}