import { useEffect, useMemo, useRef, useState } from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { MoreHorizontal, CalendarX, Trash2, Pencil, CircleUserRound } from 'lucide-react';
import { type TaskCardProps } from './types';
import { EditTaskModal } from './modals/task';

export const TaskCard = ({ task, index, onUpdated, onDeleted, workspaceId }: TaskCardProps) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const menuContainerRef = useRef<HTMLDivElement | null>(null);

    const priorityStyles = {
        none: 'bg-gray-100 text-gray-600',
        low: 'bg-green-100 text-green-700',
        medium: 'bg-yellow-100 text-yellow-700',
        high: 'bg-red-100 text-red-700',
    };

    const priorityLabel = task.priority === 'none' ? 'No Priority' : task.priority;

    const dateFormatter = useMemo(
        () => new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit' }),
        []
    );

    const createdDate = task.createdAt ? dateFormatter.format(new Date(task.createdAt)) : '-';
    const dueDate = task.dueDate ? dateFormatter.format(new Date(task.dueDate)) : 'No due date';

    const getAssigneeInitials = (name: string | null | undefined): string => {
        if (!name) return 'U';
        return name
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((part: string) => part[0]?.toUpperCase())
            .join('') || 'U';
    };

    const projectKeyDisplay = task.projectKeyPrefix && task.taskNumber
        ? `${task.projectKeyPrefix}-${task.taskNumber}`
        : '-';

    const openEditModal = () => {
        setIsMenuOpen(false);
        setIsEditModalOpen(true);
    };

    const handleDelete = () => {
        setIsMenuOpen(false);
        onDeleted(task.id);
    };

    useEffect(() => {
        if (!isMenuOpen) return;

        const handleOutsideClick = (event: MouseEvent) => {
            if (!menuContainerRef.current) return;
            if (!menuContainerRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };

        document.addEventListener('mousedown', handleOutsideClick);
        return () => document.removeEventListener('mousedown', handleOutsideClick);
    }, [isMenuOpen]);

    return (
        <>
            <Draggable draggableId={task.id.toString()} index={index}>
                {(provided) => (
                    <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        {...provided.dragHandleProps}
                        className="bg-white p-4 rounded-xl shadow-sm border border-gray-200/60 mb-3 hover:border-gray-300 transition-colors group cursor-grab active:cursor-grabbing">

                        {/* Top Row: Key Prefix Badge and Action Menu */}
                        <div className="flex justify-between items-start mb-1.5">
                            {/* Assignee Badge and Priority */}
                            <div className="flex items-center gap-2 mb-2">
                                <span className="text-xs font-bold text-gray-700 bg-gray-100 px-2 py-1 rounded">
                                    {projectKeyDisplay}
                                </span>
                                <span className={`text-xs font-bold uppercase px-2 py-1 rounded ${priorityStyles[task.priority]}`}>
                                    {priorityLabel}
                                </span>
                                {task.assigneeId && task.assigneeName ? (
                                    <div className="w-6 h-6 rounded-full bg-gray-300 text-gray-800 flex items-center justify-center text-[10px] font-semibold shrink-0">
                                        {getAssigneeInitials(task.assigneeName)}
                                    </div>
                                ) : (
                                    <CircleUserRound size={18} className="text-gray-400 shrink-0" />
                                )}
                            </div>

                            <div ref={menuContainerRef} className="relative">
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setIsMenuOpen((prev) => !prev);
                                    }}
                                    className="text-[#5B5B5B] hover:text-black hover:cursor-pointer transition-colors shrink-0"
                                    aria-label="Task actions">
                                    <MoreHorizontal size={15} />
                                </button>
                                {isMenuOpen && (
                                    <div
                                        className="absolute right-0 top-6 z-20 w-36 rounded-lg border border-gray-200 bg-white p-1 shadow-md"
                                        onClick={(e) => e.stopPropagation()}>
                                        <button
                                            type="button"
                                            onClick={openEditModal}
                                            className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:rounded-lg hover:cursor-pointer inline-flex items-center gap-2">
                                            <Pencil size={15} /> Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleDelete}
                                            className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 hover:rounded-lg hover:cursor-pointer inline-flex items-center gap-2">
                                            <Trash2 size={15} /> Delete
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Title */}
                        <h4 className="font-semibold text-black text-sm leading-snug mb-1.5">
                            {task.title}
                        </h4>

                        {task.description && (
                            <p className="text-sm text-gray-500 line-clamp-2 mb-1.5">
                                {task.description}
                            </p>
                        )}

                        {/* Footer: Dates */}
                        <div className="flex items-center justify-between text-sm text-gray-500">
                            <span>Created {createdDate}</span>
                            <div className="flex items-center gap-1 font-medium text-[#5B5B5B]">
                                <span>{dueDate}</span>
                                <CalendarX size={14} />
                            </div>
                        </div>
                    </div>
                )}
            </Draggable>

            <EditTaskModal
                isOpen={isEditModalOpen}
                onClose={() => {
                    setIsEditModalOpen(false);
                    setIsMenuOpen(false);
                }}
                task={task}
                workspaceId={workspaceId}
                onUpdated={onUpdated}
            />
        </>
    );
};