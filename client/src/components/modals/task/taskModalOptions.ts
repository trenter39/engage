import {
    ArrowDown,
    Circle,
    CircleAlert,
    CircleCheck,
    CircleDashed,
    CircleSlash,
    Equal,
} from 'lucide-react';
import {
    type TaskPriority,
    type TaskStatus,
    type WorkspaceMemberRole,
} from '../../../types/domain';
import { getEndOfWeek, getInOneWeek, getTomorrow } from '../../../utils/dateHelpers';

export type WorkspaceAssigneeOption = {
    id: number;
    name: string;
    role: WorkspaceMemberRole;
    isOwner?: boolean;
};

export const STATUS_OPTIONS: Array<{
    value: TaskStatus;
    label: string;
    icon: typeof Circle;
}> = [
    { value: 'todo', label: 'Todo', icon: Circle },
    { value: 'in_progress', label: 'In Progress', icon: CircleDashed },
    { value: 'done', label: 'Done', icon: CircleCheck },
];

export const PRIORITY_OPTIONS: Array<{
    value: TaskPriority;
    label: string;
    icon: typeof CircleSlash;
}> = [
    { value: 'none', label: 'No priority', icon: CircleSlash },
    { value: 'high', label: 'High', icon: CircleAlert },
    { value: 'medium', label: 'Medium', icon: Equal },
    { value: 'low', label: 'Low', icon: ArrowDown },
];

export const DUE_DATE_OPTIONS: Array<{
    label: string;
    getValue: () => { dateString: string; display: string };
}> = [
    { label: 'Tomorrow', getValue: getTomorrow },
    { label: 'End of this week', getValue: getEndOfWeek },
    { label: 'In one week', getValue: getInOneWeek },
];
