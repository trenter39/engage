import { useEffect, useRef } from 'react';
import { Edit2, Trash2, MoreHorizontal } from 'lucide-react';
import { type Comment } from '../types/domain';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import TextareaAutosize from 'react-textarea-autosize';

interface CommentCardProps {
    comment: Comment;
    isAuthor: boolean;
    isEditing: boolean;
    editingText: string;
    isUpdating: boolean;
    isEdited: boolean;
    formatTimestamp: (date: string) => string;
    getInitials: (name: string | null | undefined) => string;
    onEdit: (commentId: number, currentMessage: string) => void;
    onUpdateStart: (text: string) => void;
    onUpdateSave: () => Promise<void>;
    onUpdateCancel: () => void;
    onDelete: (commentId: number) => void;
}

export const CommentCard = ({
    comment,
    isAuthor,
    isEditing,
    editingText,
    isUpdating,
    isEdited,
    formatTimestamp,
    getInitials,
    onEdit,
    onUpdateStart,
    onUpdateSave,
    onUpdateCancel,
    onDelete,
}: CommentCardProps) => {
    const editTextareaRef = useRef<HTMLTextAreaElement | null>(null);

    useEffect(() => {
        if (!isEditing) {
            return;
        }

        const frame = window.requestAnimationFrame(() => {
            editTextareaRef.current?.focus();
            editTextareaRef.current?.setSelectionRange(editingText.length, editingText.length);
        });

        return () => window.cancelAnimationFrame(frame);
    }, [isEditing, editingText.length]);

    return (
        <div className="rounded-lg border border-gray-200 px-4 py-3">
            <div className="flex items-start gap-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-200 text-[12px] font-semibold text-gray-700 mt-1">
                    {getInitials(comment.userName)}
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                            <p className="text-sm font-semibold text-gray-900">
                                {comment.userName || 'User'}
                            </p>
                            <p className="text-gray-600"> • </p>
                            <p className="text-xs text-gray-500">
                                {formatTimestamp(comment.createdAt)}
                            </p>
                            {isEdited && <p className="text-xs text-gray-500">(edited)</p>}
                        </div>
                        {isAuthor && (
                            <DropdownMenu.Root>
                                <DropdownMenu.Trigger asChild>
                                    <button
                                        className="shrink-0 rounded p-1 text-gray-400 transition-colors hover:cursor-pointer hover:bg-gray-100 hover:text-gray-600"
                                        title="Comment options"
                                    >
                                        <MoreHorizontal size={16} />
                                    </button>
                                </DropdownMenu.Trigger>

                                <DropdownMenu.Portal>
                                    <DropdownMenu.Content
                                        align="end"
                                        sideOffset={4}
                                        onCloseAutoFocus={(event) => {
                                            if (isEditing) {
                                                event.preventDefault();
                                            }
                                        }}
                                        onClick={(e) => e.stopPropagation()}
                                        className="z-50 min-w-32 rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
                                    >
                                        <DropdownMenu.Item
                                            onSelect={() => onEdit(comment.id, comment.message)}
                                            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-gray-700 outline-none transition-colors hover:cursor-pointer focus:bg-gray-100"
                                        >
                                            <Edit2 size={14} />
                                            Edit
                                        </DropdownMenu.Item>
                                        <DropdownMenu.Item
                                            onSelect={() => onDelete(comment.id)}
                                            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-red-600 outline-none transition-colors hover:cursor-pointer focus:bg-red-50"
                                        >
                                            <Trash2 size={14} />
                                            Delete
                                        </DropdownMenu.Item>
                                    </DropdownMenu.Content>
                                </DropdownMenu.Portal>
                            </DropdownMenu.Root>
                        )}
                    </div>
                    {isEditing ? (
                        <div>
                            <TextareaAutosize
                                ref={editTextareaRef}
                                value={editingText}
                                onChange={(e) => onUpdateStart(e.target.value)}
                                minRows={1}
                                className="w-full bg-white text-sm text-gray-900 outline-none resize-none"
                            />
                            <div className="mt-1 flex justify-end gap-2">
                                <button
                                    onClick={onUpdateCancel}
                                    className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 hover:cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={onUpdateSave}
                                    disabled={isUpdating}
                                    className="rounded-lg bg-black px-4 py-2 text-xs font-medium text-white hover:opacity-80 hover:cursor-pointer disabled:opacity-50"
                                >
                                    {isUpdating ? 'Saving...' : 'Save changes'}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <p className="text-sm text-gray-900">{comment.message}</p>
                    )}
                </div>
            </div>
        </div>
    );
};
