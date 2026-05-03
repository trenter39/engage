import { type ReactNode } from 'react';
import { type Project, type Task, type TaskStatus, type Workspace } from '../types/domain';

export interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: ReactNode;
}

export interface KanbanBoardProps {
    projectId: number;
    workspaceId: number | null;
}

export interface TaskCardProps {
    task: Task;
    index: number;
    onUpdated: (updatedTask: Task) => void;
    onDeleted: (taskId: number) => void;
    workspaceId: number | null;
    projectId: number;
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

export interface EditTaskModalProps {
    isOpen: boolean;
    onClose: () => void;
    task: Task;
    workspaceId: number | null;
    onUpdated: (task: Task) => void;
}

export interface InvitePeopleModalProps {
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
    initialRole: string;
    onUpdated: (updated: { name: string; email: string; role: string }) => void;
}

export interface DeleteAccountModalProps {
    isOpen: boolean;
    onClose: () => void;
    onDeleted: () => void;
}