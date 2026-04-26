import api from '../api/axios';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import { TaskCard } from './TaskCard';
import { useEffect, useState } from 'react';
import { type KanbanBoardProps } from './types';
import { CreateTaskModal } from './modals/task';
import { type Task, type TaskStatus } from '../types/domain';
import { DragDropContext, Droppable, type DropResult } from '@hello-pangea/dnd';

const COLUMNS = [
    { id: 'todo', title: 'To Do' },
    { id: 'in_progress', title: 'In Progress' },
    { id: 'done', title: 'Done' }
] as const;

export const KanbanBoard = ({ projectId }: KanbanBoardProps) => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedStatus, setSelectedStatus] = useState<TaskStatus>('todo');

    useEffect(() => {
        setTasks([]);
        fetchTasks();
    }, [projectId]);

    const fetchTasks = async () => {
        try {
            const response = await api.get(`/tasks/project/${projectId}`);
            setTasks(response.data);
        } catch (error) {
            toast.error('Error fetching tasks');
        }
    };

    const openCreateModal = (status: TaskStatus) => {
        setSelectedStatus(status);
        setIsModalOpen(true);
    };

    const handleTaskCreated = (newTask: Task) => {
        setTasks((prev) => [...prev, newTask]);
    };

    const handleTaskUpdated = (updatedTask: Task) => {
        setTasks((prev) => prev.map((task) => (task.id === updatedTask.id ? updatedTask : task)));
    };

    const handleTaskDeleted = async (taskId: number) => {
        try {
            await api.delete(`/tasks/${taskId}`);
            setTasks((prev) => prev.filter((task) => task.id !== taskId));
            toast.success('Task deleted');
        } catch (error) {
            toast.error("Couldn't delete task");
        }
    };

    const onDragEnd = async (result: DropResult) => {
        const { destination, source, draggableId } = result;

        if (!destination) return;
        if (destination.droppableId === source.droppableId && destination.index === source.index) return;

        const taskId = parseInt(draggableId);
        const newStatus = destination.droppableId as Task['status'];

        const updatedTasks = tasks.map(t =>
            t.id === taskId ? { ...t, status: newStatus } : t
        );
        setTasks(updatedTasks);

        try {
            await api.put(`/tasks/${taskId}`, { status: newStatus });
        } catch (error) {
            toast.error("Couldn't save any changes");
            fetchTasks();
        }
    };

    return (
        <div className="flex h-full min-h-0 flex-col">
            <DragDropContext onDragEnd={onDragEnd}>
                <div className="flex h-full min-h-0 items-start gap-4 overflow-x-auto pb-4">
                    {COLUMNS.map((column) => (
                        <div key={column.id} className="flex max-h-full w-87.5 shrink-0 min-h-0 flex-col">

                            {/* Column Header */}
                            <div className="flex items-center justify-between border border-gray-200 rounded-lg p-3 mb-4">
                                <div className="flex items-center gap-2">
                                    <h3 className="font-medium text-sm text-black">
                                        {column.title}
                                    </h3>
                                    <span className="text-gray-500 text-sm">
                                        {tasks.filter(t => t.status === column.id).length}
                                    </span>
                                </div>

                                <button
                                    onClick={() => openCreateModal(column.id)}
                                    className="text-gray-500 hover:text-black hover:cursor-pointer transition-colors">
                                    <Plus size={16} />
                                </button>
                            </div>
                            
                            {/* Column Body */}
                            <div className="flex-1 min-h-0 overflow-y-auto rounded-xl bg-[#f4f4f5] p-4">
                                <Droppable droppableId={column.id}>
                                    {(provided) => (
                                        <div
                                            ref={provided.innerRef}
                                            {...provided.droppableProps}
                                            className="min-h-37.5 h-full">
                                            {tasks
                                                .filter((task) => task.status === column.id)
                                                .map((task, index) => (
                                                    <TaskCard
                                                        key={task.id}
                                                        task={task}
                                                        index={index}
                                                        onUpdated={handleTaskUpdated}
                                                        onDeleted={handleTaskDeleted}
                                                    />
                                                ))}
                                            {provided.placeholder}
                                        </div>
                                    )}
                                </Droppable>
                            </div>
                        </div>
                    ))}
                </div>
            </DragDropContext>

            <CreateTaskModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                projectId={projectId}
                initialStatus={selectedStatus}
                onCreated={handleTaskCreated}
            />
        </div>
    )
}