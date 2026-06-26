import { X, BadgeAlert, ChevronRight } from 'lucide-react';

interface WorkspaceStatusModalProps {
    isOpen: boolean;
    onClose: () => void;
    openTasksCount: number | undefined;
    overdueTasksCount: number | undefined;
    onNavigate: (status: 'open' | 'overdue') => void;
}

export const WorkspaceStatusModal = ({
    isOpen,
    onClose,
    openTasksCount,
    overdueTasksCount,
    onNavigate,
}: WorkspaceStatusModalProps) => {
    if (!isOpen) return null;

    const handleCardClick = (status: 'open' | 'overdue') => {
        onNavigate(status);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35">
            <div
                className="w-[90vw] max-w-md rounded-xl bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start justify-between px-6 pt-6 pb-1.5">
                    <h1 className="text-base font-semibold text-black flex items-center gap-2">
                        <BadgeAlert size={15} />
                        Workspace status
                    </h1>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition"
                        aria-label="Close status modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="px-6 mb-6">
                    <p className="max-w-87.5 text-[15px] text-gray-700 mb-4 overflow-x-auto">
                        Live counts for work that still needs attention
                    </p>

                    <div className="flex gap-4">
                        <button
                            type="button"
                            onClick={() => handleCardClick('open')}
                            className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-left transition-colors hover:cursor-pointer hover:bg-gray-50"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <div className="text-sm font-medium text-gray-600">
                                        Open tasks
                                    </div>
                                    <div className="mt-1 text-xl font-semibold text-black">
                                        {openTasksCount?.toLocaleString() || ''}
                                    </div>
                                </div>
                                <div className="mt-0.5 text-gray-400">
                                    <ChevronRight size={16} />
                                </div>
                            </div>
                        </button>

                        <button
                            type="button"
                            onClick={() => handleCardClick('overdue')}
                            className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-left transition-colors hover:cursor-pointer hover:bg-gray-50"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <div className="text-sm font-medium text-gray-600">
                                        Overdue tasks
                                    </div>
                                    <div className="mt-1 text-xl font-semibold text-black">
                                        {overdueTasksCount?.toLocaleString() || ''}
                                    </div>
                                </div>
                                <div className="mt-0.5 text-gray-400">
                                    <ChevronRight size={16} />
                                </div>
                            </div>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
