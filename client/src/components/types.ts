import { type DropResult } from '@hello-pangea/dnd';
import type { TaskGroupBy, TaskSortBy, TaskSortDirection } from '../types/taskDisplay';
import { type WorkspaceAssigneeOption } from './modals/task/taskModalOptions';
import type { Task, TaskEvent, Comment } from '../types/domain';

export type ActivityItem =
    | { type: 'event'; data: TaskEvent & { taskKey: string; taskTitle: string } }
    | { type: 'comment'; data: Comment & { taskKey: string; taskTitle: string } };

export interface CommentCardProps {
    comment: Comment;
    isAuthor: boolean;
    isEditing: boolean;
    editingText: string;
    isUpdating: boolean;
    isEdited: boolean;
    formatTimestamp: (date: string) => string;
    onEdit: (commentId: number, currentMessage: string) => void;
    onUpdateStart: (text: string) => void;
    onUpdateSave: () => Promise<void>;
    onUpdateCancel: () => void;
    onDelete: (commentId: number) => void;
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
