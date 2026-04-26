import api from '../../../api/axios';
import toast from 'react-hot-toast';
import { useState, type SubmitEvent } from 'react';
import { X, CircleDashed } from 'lucide-react';
import { type TaskPriority } from '../../../types/domain';
import { type CreateTaskModalProps } from '../../types';

export const CreateTaskModal = ({ isOpen, onClose, projectId, initialStatus, onCreated }: CreateTaskModalProps) => {
    // Form state for task fields and submit status
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [priority, setPriority] = useState<TaskPriority>('medium');
    const [assigneeId, setAssigneeId] = useState<string>('');
    const [dueDate, setDueDate] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Submit form and create a task via API
    const handleSubmit = async (e: SubmitEvent) => {
        e.preventDefault();
        if (!title.trim()) return;

        setIsSubmitting(true);
        try {
            const response = await api.post('/tasks', {
                title,
                description: description.trim() || null,
                status: initialStatus,
                priority,
                projectId,
                assigneeId: assigneeId ? Number(assigneeId) : null,
                dueDate: dueDate || null
            });

            onCreated(response.data.task);
            toast.success('Task successfully created');
            resetAndClose();
        } catch (error) {
            toast.error("Couldn't create task");
        } finally {
            setIsSubmitting(false);
        }
    };

    // Reset form fields and close the modal
    const resetAndClose = () => {
        setTitle('');
        setDescription('');
        setPriority('medium');
        setAssigneeId('');
        setDueDate('');
        onClose();
    };

    if (!isOpen) return null;

    return (
        // Backdrop overlay, clicking it closes the modal
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35"
            onClick={resetAndClose}>
            {/* Modal container; prevent clicks inside the modal from closing it */}
            <div
                className="w-full max-w-125 rounded-xl bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}>
                {/* Header with title and close button */}
                <div className="flex items-start justify-between px-6 pt-6 pb-1.5">
                    <h1 className="text-[16px] font-semibold text-black flex items-center gap-1.5">
                        <CircleDashed size={15} />
                        New task
                    </h1>
                    <button
                        type="button"
                        onClick={resetAndClose}
                        className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition"
                        aria-label="Close task modal">
                        <X size={17} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="px-6 pb-6">
                    {/* Helper text explaining what details are needed to create a task. */}
                    <p className="max-w-87.5 text-[16px] text-[#5B5B5B] mb-5">
                        Write the details below to create a new task.
                    </p>

                    <div className="space-y-3">
                        {/* Required task title */}
                        <input
                            type="text"
                            className="w-full h-11 px-4 border border-gray-200 rounded-lg outline-none focus:border-gray-400"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Task Name"
                            required
                            autoFocus
                        />

                        {/* Optional task description */}
                        <textarea
                            className="w-full min-h-28 px-4 py-3 border border-gray-200 rounded-lg outline-none resize-none focus:border-gray-400"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Task Description"
                        />

                        {/* TODO assignee select
                         <select
                            value={assigneeId}
                            onChange={(e) => setAssigneeId(e.target.value)}
                            className="w-full h-11 px-4 border border-gray-200 rounded-lg outline-none bg-white focus:border-gray-400">
                            <option value="">Unassigned</option>
                            {assigneeOptions.map((assignee) => (
                                <option key={assignee.id} value={assignee.id}>
                                    {assignee.name}
                                </option>
                            ))}
                        </select> */}

                        {/* Optional due date */}
                        <input
                            type="date"
                            value={dueDate}
                            onChange={(e) => setDueDate(e.target.value)}
                            className="w-full h-11 px-4 border border-gray-200 rounded-lg outline-none focus:border-gray-400"
                        />

                        {/* Priority quick-select buttons */}
                        <div className="grid grid-cols-3 gap-2">
                            {(['low', 'medium', 'high'] as const).map((p) => (
                                <button
                                    key={p}
                                    type="button"
                                    onClick={() => setPriority(p)}
                                    className={`h-10 text-xs font-semibold uppercase rounded-lg border transition-colors hover:cursor-pointer ${priority === p
                                        ? 'bg-black text-white border-black'
                                        : 'bg-white border-gray-200 text-gray-600 hover:border-gray-400'
                                        }`}>
                                    {p === 'low' ? 'Low' : p === 'medium' ? 'Medium' : 'High'}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Primary submit action */}
                    <div className="mt-6 flex justify-end">
                        <button
                            type="submit"
                            disabled={isSubmitting || !title.trim()}
                            className="w-full bg-black text-white py-3.5 rounded-lg font-medium hover:opacity-90 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                            {isSubmitting ? 'Creating task...' : 'Create task'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}