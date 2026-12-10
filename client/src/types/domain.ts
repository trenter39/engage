import type { AvatarColor } from '../constants/avatarColors';
export type { AvatarColor } from '../constants/avatarColors';

export type TaskStatus = 'todo' | 'in_progress' | 'done';

export type TaskPriority = 'none' | 'low' | 'medium' | 'high';

export type WorkspaceMemberRole = 'owner' | 'admin' | 'member';

export interface Task {
    id: number;
    title: string;
    description: string | null;
    status: TaskStatus;
    priority: TaskPriority;
    createdAt: string;
    updatedAt: string;
    dueDate?: string;
    assigneeId: number | null;
    assigneeName?: string | null;
    assigneeAvatarColor?: AvatarColor | null;
    projectId: number;
    projectKeyPrefix?: string;
    taskNumber?: number;
    startedAt: string | null;
    resolvedAt: string | null;
    completedById: number | null;
}

export type TaskEventType =
    | 'task_created'
    | 'task_resolved'
    | 'task_reopened'
    | 'priority_changed'
    | 'assignee_changed'
    | 'title_changed'
    | 'description_changed'
    | 'status_changed'
    | 'due_date_changed'
    | 'field_updated'
    | 'comment_added';

export type TaskEventChange = {
    field: string;
    from: string | null;
    to: string | null;
};

export interface TaskEvent {
    id: number;
    taskId: number;
    eventType: TaskEventType;
    changes: TaskEventChange[];
    createdAt: string;
    actorId: number;
    actorName: string | null;
    actorAvatarColor: AvatarColor | null;
}

export interface Comment {
    id: number;
    taskId: number;
    userId: number;
    userName: string | null;
    userAvatarColor: AvatarColor | null;
    message: string;
    createdAt: string;
    updatedAt: string;
}

export interface Workspace {
    id: number;
    name: string;
    description: string;
    ownerId: number;
    inviteToken: string;
    createdAt: string;
    membersCount: number;
    projectsCount: number;
}

export interface WorkspaceMember {
    id: number;
    name: string;
    email: string;
    role: WorkspaceMemberRole;
    avatarColor: AvatarColor;
    isOwner?: boolean;
    joinedAt?: string;
}

export type WorkspaceAssignee = Pick<
    WorkspaceMember,
    'id' | 'name' | 'role' | 'isOwner' | 'avatarColor'
>;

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
