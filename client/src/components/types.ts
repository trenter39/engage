import { type ReactNode } from 'react';
import {
    type Project,
    type Task,
    type TaskPriority,
    type TaskStatus,
    type Workspace,
} from '../types/domain';
import { type DropResult } from '@hello-pangea/dnd';
import { type TaskGroupBy, type TaskSortBy, type TaskSortDirection } from '../utils/taskView';
import { type WorkspaceAssigneeOption } from './modals/task/taskModalOptions';

export interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: ReactNode;
}

export interface TaskBoardProps {
    tasks: Task[];
    projectId?: number;
    workspaceId: number | null;
    assignees: WorkspaceAssigneeOption[];
    isAssigneesLoading: boolean;
    groupBy: TaskGroupBy;
    sortBy: TaskSortBy;
    sortDirection: TaskSortDirection;
    onTaskCreated: (task: Task) => void;
    onTaskUpdated: (updatedTask: Task) => void;
    onTaskDeleted: (taskId: number) => void;
    onDragEnd: (result: DropResult) => Promise<void>;
    allowCreateTask?: boolean;
}

export interface TaskCardProps {
    task: Task;
    index: number;
    onUpdated: (updatedTask: Task) => void;
    onDeleted: (taskId: number) => void;
    workspaceId: number | null;
    projectId?: number;
    assignees: WorkspaceAssigneeOption[];
    isAssigneesLoading: boolean;
    isDragDisabled?: boolean;
}

export interface CreateWorkspaceModalProps {
    isOpen: boolean;
    onClose: () => void;
    onCreated: (workspace: Workspace) => void;
}

export interface CreateProjectModalProps {
    isOpen: boolean;
    onClose: () => void;
    workspaceId: number | null;
    onCreated: (project: Project & { createdAt: string }) => void;
}

export interface CreateTaskModalProps {
    isOpen: boolean;
    onClose: () => void;
    projectId: number;
    workspaceId: number | null;
    initialStatus: TaskStatus;
    initialPriority?: TaskPriority;
    initialAssigneeId?: number | null;
    onCreated: (task: Task) => void;
}

export interface EditWorkspaceModalProps {
    isOpen: boolean;
    workspace: Workspace | null;
    onClose: () => void;
    onUpdated: (workspace: Workspace) => void;
}

export interface EditProjectModalProps {
    isOpen: boolean;
    onClose: () => void;
    project: Project | null;
    onUpdated: (project: Project) => void;
}

export interface InviteMemberModalProps {
    isOpen: boolean;
    onClose: () => void;
    workspaceId: number | null;
    workspaceName?: string;
}

export interface ChangePasswordModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export interface EditPersonalInfoModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialName: string;
    initialEmail: string;
    onUpdated: (updated: { name: string; email: string }) => void;
}

export interface DeleteAccountModalProps {
    isOpen: boolean;
    onClose: () => void;
    onDeleted: () => void;
}
