import { useState, useEffect } from 'react';
import {
    Settings2,
    ChevronDown,
    Check,
    ArrowUpNarrowWide,
    ArrowDownWideNarrow,
    LayoutList,
    LayoutGrid,
} from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as Popover from '@radix-ui/react-popover';

import type {
    ViewMode,
    TaskGroupBy,
    TaskSortBy,
    TaskSortDirection,
    CompletedTasksFilter,
    DisplaySettings,
} from '../types/taskDisplay';
import {
    GROUP_BY_OPTIONS,
    SORT_BY_OPTIONS,
    COMPLETED_TASK_OPTIONS,
    GROUP_BY_LABEL_BY_VALUE,
    SORT_BY_LABEL_BY_VALUE,
    COMPLETED_TASK_LABEL_BY_VALUE,
    DEFAULT_SETTINGS,
} from '../types/taskDisplay';

import type { Project } from '../types/domain';

interface TaskDisplaySettingsProps {
    showProjectFilter?: boolean;
    onChange: (settings: DisplaySettings) => void;
    initialValues?: Partial<DisplaySettings>;
    projectList: Project[];
    displayPopoverOpen: boolean;
    setDisplayPopoverOpen: (open: boolean) => void;
}

export const TaskDisplaySettings = ({
    showProjectFilter = false,
    onChange,
    initialValues,
    projectList,
    displayPopoverOpen,
    setDisplayPopoverOpen,
}: TaskDisplaySettingsProps) => {
    const [viewMode, setViewMode] = useState<ViewMode>(
        initialValues?.viewMode ?? DEFAULT_SETTINGS.viewMode
    );
    const [groupBy, setGroupBy] = useState<TaskGroupBy>(
        initialValues?.groupBy ?? DEFAULT_SETTINGS.groupBy
    );
    const [sortBy, setSortBy] = useState<TaskSortBy>(
        initialValues?.sortBy ?? DEFAULT_SETTINGS.sortBy
    );
    const [sortDirection, setSortDirection] = useState<TaskSortDirection>(
        initialValues?.sortDirection ?? DEFAULT_SETTINGS.sortDirection
    );
    const [completedTasks, setCompletedTasks] = useState<CompletedTasksFilter>(
        initialValues?.completedTasks ?? DEFAULT_SETTINGS.completedTasks
    );
    const [selectedProjectId, setSelectedProjectId] = useState<number | null>(
        initialValues?.selectedProjectId ?? null
    );

    useEffect(() => {
        onChange({
            viewMode,
            groupBy,
            sortBy,
            sortDirection,
            completedTasks,
            selectedProjectId,
        });
    }, [viewMode, groupBy, sortBy, sortDirection, completedTasks, selectedProjectId, onChange]);

    const resetDisplaySettings = () => {
        setViewMode(DEFAULT_SETTINGS.viewMode);
        setGroupBy(DEFAULT_SETTINGS.groupBy);
        setSortBy(DEFAULT_SETTINGS.sortBy);
        setSortDirection(DEFAULT_SETTINGS.sortDirection);
        setCompletedTasks(DEFAULT_SETTINGS.completedTasks);
        setSelectedProjectId(null);
    };

    const shouldShowResetButton =
        viewMode !== DEFAULT_SETTINGS.viewMode ||
        groupBy !== DEFAULT_SETTINGS.groupBy ||
        sortBy !== DEFAULT_SETTINGS.sortBy ||
        sortDirection !== DEFAULT_SETTINGS.sortDirection ||
        completedTasks !== DEFAULT_SETTINGS.completedTasks ||
        (showProjectFilter && selectedProjectId !== null);

    const SortDirectionIcon = sortDirection === 'asc' ? ArrowUpNarrowWide : ArrowDownWideNarrow;

    return (
        <Popover.Root open={displayPopoverOpen} onOpenChange={setDisplayPopoverOpen}>
            <Popover.Trigger asChild>
                <button
                    type="button"
                    className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-semibold text-black transition-colors hover:cursor-pointer hover:bg-gray-50"
                >
                    <Settings2 size={14} />
                    Display
                </button>
            </Popover.Trigger>

            <Popover.Portal>
                <Popover.Content
                    align="end"
                    sideOffset={8}
                    className="z-50 min-w-80 rounded-2xl border border-gray-200 bg-white p-0 shadow-xl"
                    onOpenAutoFocus={(event) => event.preventDefault()}
                >
                    <div className="flex flex-col">
                        {/* View mode selection */}
                        <div className="flex gap-2 justify-center px-4 py-4">
                            <button
                                type="button"
                                onClick={() => setViewMode('list')}
                                className={`w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold transition-colors hover:cursor-pointer ${
                                    viewMode === 'list'
                                        ? 'bg-gray-100 text-black'
                                        : 'text-gray-600 hover:text-black'
                                }`}
                            >
                                <span className="flex items-center justify-center gap-1 font-semibold">
                                    <LayoutList size={15} />
                                    <span>List</span>
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('board')}
                                className={`w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold transition-colors hover:cursor-pointer ${
                                    viewMode === 'board'
                                        ? 'bg-gray-100 text-black'
                                        : 'text-gray-600 hover:text-black'
                                }`}
                            >
                                <span className="flex items-center justify-center gap-1 font-semibold">
                                    <LayoutGrid size={15} />
                                    <span>Board</span>
                                </span>
                            </button>
                        </div>

                        {/* Grouping row */}
                        <div className="flex items-center justify-between px-4 py-2">
                            <div className="text-sm font-semibold text-black">Grouping</div>
                            <DropdownMenu.Root>
                                <DropdownMenu.Trigger asChild>
                                    <button
                                        type="button"
                                        className="inline-flex items-center justify-between rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-black gap-3 hover:cursor-pointer "
                                    >
                                        <span>{GROUP_BY_LABEL_BY_VALUE[groupBy]}</span>
                                        <ChevronDown size={14} />
                                    </button>
                                </DropdownMenu.Trigger>
                                <DropdownMenu.Portal>
                                    <DropdownMenu.Content
                                        side="bottom"
                                        align="end"
                                        sideOffset={2}
                                        className="z-50 mt-2 w-36 rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
                                    >
                                        {GROUP_BY_OPTIONS.map((option) => {
                                            return (
                                                <DropdownMenu.Item
                                                    key={option.value}
                                                    onSelect={() => setGroupBy(option.value)}
                                                    className="flex items-center justify-between rounded-md px-3 py-2 text-sm text-gray-800 outline-none transition-colors hover:cursor-pointer hover:bg-gray-100 focus:bg-gray-100"
                                                >
                                                    <span>{option.label}</span>
                                                    {groupBy === option.value ? (
                                                        <Check size={14} className="text-black" />
                                                    ) : null}
                                                </DropdownMenu.Item>
                                            );
                                        })}
                                    </DropdownMenu.Content>
                                </DropdownMenu.Portal>
                            </DropdownMenu.Root>
                        </div>

                        {/* Sorting row */}
                        <div className="flex items-center justify-between px-4 py-2">
                            <div className="flex items-center gap-3">
                                <div className="text-sm font-semibold text-black">Sorting</div>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    aria-label={
                                        sortDirection === 'asc'
                                            ? 'Set descending sort order'
                                            : 'Set ascending sort order'
                                    }
                                    onClick={() =>
                                        setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
                                    }
                                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg  text-gray-700 transition-colors hover:cursor-pointer hover:bg-gray-100 hover:text-black"
                                >
                                    <SortDirectionIcon size={14} />
                                </button>

                                <DropdownMenu.Root>
                                    <DropdownMenu.Trigger asChild>
                                        <button
                                            type="button"
                                            className="inline-flex items-center justify-between rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-black gap-3 hover:cursor-pointer"
                                        >
                                            <span>{SORT_BY_LABEL_BY_VALUE[sortBy]}</span>
                                            <ChevronDown size={14} />
                                        </button>
                                    </DropdownMenu.Trigger>
                                    <DropdownMenu.Portal>
                                        <DropdownMenu.Content
                                            side="bottom"
                                            align="end"
                                            sideOffset={2}
                                            className="z-50 mt-1 w-44 rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
                                        >
                                            {SORT_BY_OPTIONS.map((option) => {
                                                return (
                                                    <DropdownMenu.Item
                                                        key={option.value}
                                                        onSelect={() => setSortBy(option.value)}
                                                        className="flex items-center justify-between rounded-md px-3 py-2 text-sm text-gray-800 outline-none transition-colors hover:cursor-pointer hover:bg-gray-100 focus:bg-gray-100"
                                                    >
                                                        <span>{option.label}</span>
                                                        {sortBy === option.value ? (
                                                            <Check
                                                                size={14}
                                                                className="text-black"
                                                            />
                                                        ) : null}
                                                    </DropdownMenu.Item>
                                                );
                                            })}
                                        </DropdownMenu.Content>
                                    </DropdownMenu.Portal>
                                </DropdownMenu.Root>
                            </div>
                        </div>

                        <div className="h-px bg-gray-200 w-full mt-2" />

                        {/* Completed tasks row */}
                        <div className="flex items-center justify-between p-4">
                            <div className="text-sm font-semibold text-black">Completed tasks</div>
                            <DropdownMenu.Root>
                                <DropdownMenu.Trigger asChild>
                                    <button
                                        type="button"
                                        className="inline-flex items-center justify-between rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-black gap-3 hover:cursor-pointer"
                                    >
                                        <span>{COMPLETED_TASK_LABEL_BY_VALUE[completedTasks]}</span>
                                        <ChevronDown size={14} />
                                    </button>
                                </DropdownMenu.Trigger>
                                <DropdownMenu.Portal>
                                    <DropdownMenu.Content
                                        side="bottom"
                                        align="end"
                                        sideOffset={2}
                                        className="z-50 mt-2 w-44 rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
                                    >
                                        {COMPLETED_TASK_OPTIONS.map((option) => {
                                            return (
                                                <DropdownMenu.Item
                                                    key={option.value}
                                                    onSelect={() => setCompletedTasks(option.value)}
                                                    className="flex items-center justify-between rounded-md px-3 py-2 text-sm text-gray-800 outline-none transition-colors hover:cursor-pointer hover:bg-gray-100 focus:bg-gray-100"
                                                >
                                                    <span>{option.label}</span>
                                                    {completedTasks === option.value ? (
                                                        <Check size={14} className="text-black" />
                                                    ) : null}
                                                </DropdownMenu.Item>
                                            );
                                        })}
                                    </DropdownMenu.Content>
                                </DropdownMenu.Portal>
                            </DropdownMenu.Root>
                        </div>

                        {/* Project filter row (conditional) */}
                        {showProjectFilter && (
                            <>
                                <div className="h-px bg-gray-200 w-full" />
                                <div className="flex items-center justify-between p-4">
                                    <div className="text-sm font-semibold text-black">Project</div>
                                    <DropdownMenu.Root>
                                        <DropdownMenu.Trigger asChild>
                                            <button
                                                type="button"
                                                className="inline-flex items-center justify-between rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-black gap-3 hover:cursor-pointer"
                                            >
                                                <span>
                                                    {selectedProjectId === null
                                                        ? 'All projects'
                                                        : projectList.find(
                                                              (p) => p.id === selectedProjectId
                                                          )?.name || 'Unknown'}
                                                </span>
                                                <ChevronDown size={14} />
                                            </button>
                                        </DropdownMenu.Trigger>
                                        <DropdownMenu.Portal>
                                            <DropdownMenu.Content
                                                side="bottom"
                                                align="end"
                                                sideOffset={2}
                                                className="z-50 mt-2 w-56 rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
                                            >
                                                <DropdownMenu.Item
                                                    onSelect={() => setSelectedProjectId(null)}
                                                    className="flex items-center justify-between rounded-md px-3 py-2 text-sm text-gray-800 outline-none transition-colors hover:cursor-pointer hover:bg-gray-100"
                                                >
                                                    <span>All projects</span>
                                                    {selectedProjectId === null ? (
                                                        <Check size={14} className="text-black" />
                                                    ) : null}
                                                </DropdownMenu.Item>
                                                <DropdownMenu.Separator className="my-1 h-px bg-gray-200" />
                                                {projectList.map((project) => (
                                                    <DropdownMenu.Item
                                                        key={project.id}
                                                        onSelect={() =>
                                                            setSelectedProjectId(project.id)
                                                        }
                                                        className="flex items-center justify-between rounded-md px-3 py-2 text-sm text-gray-800 outline-none transition-colors hover:cursor-pointer hover:bg-gray-100"
                                                    >
                                                        <span>{project.name}</span>
                                                        {selectedProjectId === project.id ? (
                                                            <Check
                                                                size={14}
                                                                className="text-black"
                                                            />
                                                        ) : null}
                                                    </DropdownMenu.Item>
                                                ))}
                                            </DropdownMenu.Content>
                                        </DropdownMenu.Portal>
                                    </DropdownMenu.Root>
                                </div>
                            </>
                        )}

                        {shouldShowResetButton ? (
                            <>
                                <div className="h-px bg-gray-200 w-full mt-1" />
                                <div className="flex justify-end py-2">
                                    <button
                                        type="button"
                                        onClick={resetDisplaySettings}
                                        className="rounded-lg px-3 py-2 text-sm font-semibold text-black transition-colors hover:cursor-pointer hover:bg-gray-100 mr-4"
                                    >
                                        Reset to default values
                                    </button>
                                </div>
                            </>
                        ) : null}
                    </div>
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
};
