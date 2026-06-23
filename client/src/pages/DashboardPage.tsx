import { useMemo, useState, useEffect } from 'react';
import { useLoaderData, useNavigate, useParams } from 'react-router-dom';
import { Briefcase, LineChart, ChevronRight, Check, ChevronDown, BadgeAlert } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as Popover from '@radix-ui/react-popover';
import { formatDateShort, getDateString } from '../utils/dateHelpers';
import { DatePickerModal } from '../components/modals/task/DatePickerModal';
import useWorkspaceMetrics from '../hooks/useWorkspaceMetrics';
import useWorkspaceThroughputTasks from '../hooks/useWorkspaceThroughputTasks';
import OverviewCards from '../components/dashboard/OverviewCards';
import TaskThroughput from '../components/dashboard/TaskThroughput';
import ProjectBreakdown from '../components/dashboard/ProjectBreakdown';
import PerformanceOverview from '../components/dashboard/PerformanceOverview';
import { dashboardLoader } from './loaders/DashboardPage.loader';

type TimeframeValue = 'current' | 'last' | 'custom';
type UnitValue = 'day' | 'week' | 'month' | 'year';
type DatePickerMode = 'from' | 'to' | null;

const DEFAULT_TIMEFRAME: TimeframeValue = 'current';
const DEFAULT_UNIT: UnitValue = 'month';

const TIMEFRAME_LABELS: Record<TimeframeValue, string> = {
    current: 'Current',
    last: 'Last',
    custom: 'Custom',
};

const UNIT_LABELS: Record<UnitValue, string> = {
    day: 'Day',
    week: 'Week',
    month: 'Month',
    year: 'Year',
};

const UNIT_TO_GROUP_BY: Record<UnitValue, 'day' | 'week' | 'month'> = {
    day: 'day',
    week: 'day',
    month: 'week',
    year: 'month',
};

const DATE_RANGE_LABELS: Record<TimeframeValue, string> = {
    current: 'Current range',
    last: 'Previous range',
    custom: 'Custom range',
};

const startOfDay = (date: Date): Date => {
    const next = new Date(date);
    next.setHours(0, 0, 0, 0);
    return next;
};

const endOfDayIso = (dateString: string): string =>
    new Date(`${dateString}T23:59:59.999`).toISOString();

const getStartOfWeekMonday = (date: Date): Date => {
    const next = startOfDay(date);
    const mondayOffset = (next.getDay() + 6) % 7;
    next.setDate(next.getDate() - mondayOffset);
    return next;
};

const getDateRangeForSelection = (
    timeframe: TimeframeValue,
    unit: UnitValue,
    customStart: string,
    customEnd: string
): { start: string; end: string; groupBy: 'day' | 'week' | 'month' } | null => {
    const today = startOfDay(new Date());
    const todayString = getDateString(today);

    if (timeframe === 'custom') {
        if (!customStart || !customEnd) {
            return null;
        }

        const start = customStart <= customEnd ? customStart : customEnd;
        const end = customStart <= customEnd ? customEnd : customStart;

        return {
            start,
            end,
            groupBy: calculateGroupByFromDateRange(start, end),
        };
    }

    if (unit === 'day') {
        const day =
            timeframe === 'current'
                ? todayString
                : getDateString(
                      new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
                  );
        return { start: day, end: day, groupBy: UNIT_TO_GROUP_BY[unit] };
    }

    if (unit === 'week') {
        const currentWeekStart = getStartOfWeekMonday(today);
        if (timeframe === 'current') {
            return {
                start: getDateString(currentWeekStart),
                end: todayString,
                groupBy: UNIT_TO_GROUP_BY[unit],
            };
        }

        const lastWeekStart = new Date(currentWeekStart);
        lastWeekStart.setDate(lastWeekStart.getDate() - 7);
        const lastWeekEnd = new Date(lastWeekStart);
        lastWeekEnd.setDate(lastWeekEnd.getDate() + 6);
        return {
            start: getDateString(lastWeekStart),
            end: getDateString(lastWeekEnd),
            groupBy: UNIT_TO_GROUP_BY[unit],
        };
    }

    if (unit === 'month') {
        if (timeframe === 'current') {
            return {
                start: getDateString(new Date(today.getFullYear(), today.getMonth(), 1)),
                end: todayString,
                groupBy: UNIT_TO_GROUP_BY[unit],
            };
        }

        return {
            start: getDateString(new Date(today.getFullYear(), today.getMonth() - 1, 1)),
            end: getDateString(new Date(today.getFullYear(), today.getMonth(), 0)),
            groupBy: UNIT_TO_GROUP_BY[unit],
        };
    }

    if (timeframe === 'current') {
        return {
            start: getDateString(new Date(today.getFullYear(), 0, 1)),
            end: todayString,
            groupBy: UNIT_TO_GROUP_BY[unit],
        };
    }

    return {
        start: getDateString(new Date(today.getFullYear() - 1, 0, 1)),
        end: getDateString(new Date(today.getFullYear() - 1, 11, 31)),
        groupBy: UNIT_TO_GROUP_BY[unit],
    };
};

const formatRangeLabel = (start: string, end: string) => {
    if (start === end) {
        return formatDateShort(start);
    }

    return `${formatDateShort(start)} - ${formatDateShort(end)}`;
};

const getRangeSummary = (
    timeframe: TimeframeValue,
    unit: UnitValue,
    customStart: string,
    customEnd: string
) => {
    const selectionRange = getDateRangeForSelection(timeframe, unit, customStart, customEnd);

    if (timeframe === 'custom') {
        if (!customStart && !customEnd) {
            return 'Select from and to dates';
        }

        if (customStart && !customEnd) {
            return `From ${formatDateShort(customStart)} - select to`;
        }

        if (!customStart && customEnd) {
            return `Select from - ${formatDateShort(customEnd)}`;
        }

        return selectionRange
            ? formatRangeLabel(selectionRange.start, selectionRange.end)
            : 'Select from and to dates';
    }

    return selectionRange
        ? formatRangeLabel(selectionRange.start, selectionRange.end)
        : 'No range selected';
};

const hasCustomDateRange = (
    timeframe: TimeframeValue,
    unit: UnitValue,
    customStart: string,
    customEnd: string
) =>
    timeframe !== DEFAULT_TIMEFRAME ||
    unit !== DEFAULT_UNIT ||
    customStart !== '' ||
    customEnd !== '';

const calculateGroupByFromDateRange = (
    startStr: string,
    endStr: string
): 'day' | 'week' | 'month' => {
    if (!startStr || !endStr) return 'day';
    const start = new Date(startStr);
    const end = new Date(endStr);
    const diffMs = end.getTime() - start.getTime();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);

    if (diffDays <= 7) return 'day';
    if (diffDays <= 31) return 'week';
    return 'month';
};

export const DashboardPage = () => {
    const { workspaceId } = useParams();
    const numericWorkspaceId = workspaceId ? Number(workspaceId) : null;
    const loaderData = useLoaderData() as Awaited<ReturnType<typeof dashboardLoader>> | undefined;
    const workspaceName = loaderData?.workspaceName ?? 'Workspace';
    const canLoadPerformance = loaderData?.workspaceLoaded ?? false;

    const [timeframe, setTimeframe] = useState<TimeframeValue>(DEFAULT_TIMEFRAME);
    const [unit, setUnit] = useState<UnitValue>(DEFAULT_UNIT);
    const [datePickerMode, setDatePickerMode] = useState<DatePickerMode>(null);
    const [customStart, setCustomStart] = useState<string>('');
    const [customEnd, setCustomEnd] = useState<string>('');

    useEffect(() => {
        if (timeframe !== 'custom') return;

        const today = startOfDay(new Date());
        const oneMonthAgo = new Date(today);
        oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

        if (!customStart) setCustomStart(getDateString(oneMonthAgo));
        if (!customEnd) setCustomEnd(getDateString(today));
    }, [timeframe]);

    const activeRange = useMemo(
        () => getDateRangeForSelection(timeframe, unit, customStart, customEnd),
        [timeframe, unit, customStart, customEnd]
    );

    const defaultRange = useMemo(
        () => getDateRangeForSelection(DEFAULT_TIMEFRAME, DEFAULT_UNIT, '', ''),
        []
    );

    const activeGroupBy = activeRange?.groupBy ?? UNIT_TO_GROUP_BY[DEFAULT_UNIT];

    const opts = useMemo(() => {
        if (!activeRange) {
            return undefined;
        }

        return {
            groupBy: activeGroupBy,
            start: new Date(`${activeRange.start}T00:00:00`).toISOString(),
            end: endOfDayIso(activeRange.end),
        };
    }, [activeGroupBy, activeRange]);

    const currentRangeLabel = useMemo(
        () => getRangeSummary(timeframe, unit, customStart, customEnd),
        [timeframe, unit, customStart, customEnd]
    );

    const shouldShowResetButton = hasCustomDateRange(timeframe, unit, customStart, customEnd);

    const resetDateRange = () => {
        setTimeframe(DEFAULT_TIMEFRAME);
        setUnit(DEFAULT_UNIT);
        setCustomStart('');
        setCustomEnd('');
        setDatePickerMode(null);
    };

    const handleDateSelect = (dateString: string) => {
        if (datePickerMode === 'from') setCustomStart(dateString);
        else if (datePickerMode === 'to') setCustomEnd(dateString);
        setDatePickerMode(null);
    };

    const { data, isLoading, error } = useWorkspaceMetrics(numericWorkspaceId, opts);

    const metrics = data ?? loaderData?.metrics;
    const projects = metrics?.projects ?? [];
    const throughputProjectIds = useMemo(
        () => projects.map((project) => project.projectId),
        [projects]
    );
    const {
        tasks: throughputTasks,
        isLoading: isThroughputLoading,
        error: throughputError,
    } = useWorkspaceThroughputTasks(throughputProjectIds);
    const throughputDateRange = useMemo(() => {
        const rangeToUse = activeRange ?? defaultRange;
        return rangeToUse ? { start: rangeToUse.start, end: rangeToUse.end } : null;
    }, [activeRange, defaultRange]);

    const navigate = useNavigate();

    const openTaskStatusPage = (status: 'open' | 'overdue') => {
        if (!workspaceId) return;
        navigate(`/workspace/${workspaceId}/tasks/${status}`);
    };

    const statusCard = (
        title: string,
        value: string | number,
        tone: 'neutral' | 'warning',
        onClick: () => void
    ) => (
        <button
            type="button"
            onClick={onClick}
            className={[
                'w-full rounded-lg border px-4 py-3 text-left transition-colors hover:cursor-pointer hover:bg-gray-50',
                tone === 'warning' ? 'border-gray-200 bg-white' : 'border-gray-200 bg-white',
            ].join(' ')}
        >
            <div className="flex items-start justify-between gap-3">
                <div>
                    <div className="text-sm font-medium text-gray-600">{title}</div>
                    <div className="mt-1 text-xl font-semibold text-black">{value}</div>
                </div>
                <div className="mt-0.5 text-gray-400">
                    <ChevronRight size={16} />
                </div>
            </div>
        </button>
    );

    return (
        <div className="flex flex-col h-full bg-white">
            <div className="flex items-center gap-2.5 px-6 py-4 border-b border-gray-200 text-sm">
                <div className="flex items-center gap-1 font-semibold text-black">
                    <Briefcase size={16} />
                    <span>{workspaceName}</span>
                </div>
                <ChevronRight size={16} className="text-gray-400" />
                <div className="flex items-center gap-1 font-semibold text-black">
                    <LineChart size={16} />
                    <span>Dashboard</span>
                </div>
            </div>

            <div className="flex-1 overflow-auto p-6">
                {isLoading && !metrics && (
                    <div className="text-sm text-gray-500">Loading metrics…</div>
                )}
                {error && <div className="text-sm text-red-500">{error}</div>}

                {metrics && (
                    <div className="space-y-6 max-w-7xl mx-auto">
                        <section className="w-full lg:w-[49.25%]">
                            <div className="mb-3 flex items-end justify-between gap-4">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <BadgeAlert size={14} />
                                        <span className="font-semibold text-black">
                                            Task status
                                        </span>
                                    </div>
                                    <div className="mt-1 text-xs text-gray-500">
                                        Live counts for work that still needs attention
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                {statusCard(
                                    'Open tasks',
                                    metrics.summary.openTasks.toLocaleString(),
                                    'neutral',
                                    () => openTaskStatusPage('open')
                                )}
                                {statusCard(
                                    'Overdue tasks',
                                    metrics.summary.overdueTasks.toLocaleString(),
                                    'warning',
                                    () => openTaskStatusPage('overdue')
                                )}
                            </div>
                        </section>

                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600">
                                <span className="font-semibold text-gray-900">
                                    {DATE_RANGE_LABELS[timeframe]}:
                                </span>{' '}
                                {currentRangeLabel}
                            </div>

                            <Popover.Root>
                                <Popover.Trigger asChild>
                                    <button
                                        type="button"
                                        className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-black transition-colors hover:bg-gray-50 hover:cursor-pointer"
                                    >
                                        <span>Date range</span>
                                        <ChevronDown size={14} className="text-gray-500" />
                                    </button>
                                </Popover.Trigger>

                                <Popover.Portal>
                                    <Popover.Content
                                        align="end"
                                        sideOffset={8}
                                        onOpenAutoFocus={(event) => event.preventDefault()}
                                        onPointerDownOutside={(event) => {
                                            if (datePickerMode !== null) event.preventDefault();
                                        }}
                                        onFocusOutside={(event) => {
                                            if (datePickerMode !== null) event.preventDefault();
                                        }}
                                        onInteractOutside={(event) => {
                                            if (datePickerMode !== null) event.preventDefault();
                                        }}
                                        className="z-40 min-w-88 overflow-hidden rounded-2xl border border-gray-200 bg-white p-0 shadow-xl"
                                    >
                                        <div className="flex flex-col">
                                            <div className="flex items-center justify-between gap-4 px-4 py-3">
                                                <div>
                                                    <div className="text-sm font-semibold text-gray-900">
                                                        Timeframe
                                                    </div>
                                                    <div className="text-xs text-gray-500">
                                                        Choose the period to inspect
                                                    </div>
                                                </div>
                                                <DropdownMenu.Root>
                                                    <DropdownMenu.Trigger asChild>
                                                        <button
                                                            type="button"
                                                            className="inline-flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-black transition-colors hover:bg-gray-50 hover:cursor-pointer"
                                                        >
                                                            <span>
                                                                {TIMEFRAME_LABELS[timeframe]}
                                                            </span>
                                                            <ChevronDown size={14} />
                                                        </button>
                                                    </DropdownMenu.Trigger>
                                                    <DropdownMenu.Portal>
                                                        <DropdownMenu.Content
                                                            side="bottom"
                                                            align="end"
                                                            sideOffset={6}
                                                            className="z-50 mt-1 w-44 overflow-hidden rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
                                                        >
                                                            {(
                                                                [
                                                                    'current',
                                                                    'last',
                                                                    'custom',
                                                                ] as const
                                                            ).map((value) => (
                                                                <DropdownMenu.Item
                                                                    key={value}
                                                                    onSelect={() =>
                                                                        setTimeframe(value)
                                                                    }
                                                                    className="flex items-center justify-between rounded-md px-3 py-2 text-sm text-gray-800 outline-none transition-colors hover:cursor-pointer hover:bg-gray-100 focus:bg-gray-100"
                                                                >
                                                                    <span>
                                                                        {TIMEFRAME_LABELS[value]}
                                                                    </span>
                                                                    {timeframe === value ? (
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

                                            {timeframe !== 'custom' ? (
                                                <div className="flex items-center justify-between gap-4 px-4 py-3">
                                                    <div>
                                                        <div className="text-sm font-semibold text-gray-900">
                                                            Unit
                                                        </div>
                                                        <div className="text-xs text-gray-500">
                                                            Controls how the data is grouped
                                                        </div>
                                                    </div>
                                                    <DropdownMenu.Root>
                                                        <DropdownMenu.Trigger asChild>
                                                            <button
                                                                type="button"
                                                                className="inline-flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-black transition-colors hover:bg-gray-50 hover:cursor-pointer"
                                                            >
                                                                <span>{UNIT_LABELS[unit]}</span>
                                                                <ChevronDown size={14} />
                                                            </button>
                                                        </DropdownMenu.Trigger>
                                                        <DropdownMenu.Portal>
                                                            <DropdownMenu.Content
                                                                side="bottom"
                                                                align="end"
                                                                sideOffset={6}
                                                                className="z-50 mt-1 w-44 overflow-hidden rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
                                                            >
                                                                {(
                                                                    [
                                                                        'day',
                                                                        'week',
                                                                        'month',
                                                                        'year',
                                                                    ] as const
                                                                ).map((value) => (
                                                                    <DropdownMenu.Item
                                                                        key={value}
                                                                        onSelect={() =>
                                                                            setUnit(value)
                                                                        }
                                                                        className="flex items-center justify-between rounded-md px-3 py-2 text-sm text-gray-800 outline-none transition-colors hover:cursor-pointer hover:bg-gray-100 focus:bg-gray-100"
                                                                    >
                                                                        <span>
                                                                            {UNIT_LABELS[value]}
                                                                        </span>
                                                                        {unit === value ? (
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
                                            ) : (
                                                <div className="px-4 py-3">
                                                    <div className="mb-3 flex items-center justify-between gap-4">
                                                        <div>
                                                            <div className="text-sm font-semibold text-gray-900">
                                                                Custom dates
                                                            </div>
                                                            <div className="text-xs text-gray-500">
                                                                Select a from and to date
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-2 gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setDatePickerMode('from')
                                                            }
                                                            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-left text-sm text-black transition-colors hover:bg-gray-50 hover:cursor-pointer"
                                                        >
                                                            <span className="block text-xs uppercase tracking-wide text-gray-500">
                                                                From
                                                            </span>
                                                            <span>
                                                                {customStart
                                                                    ? formatDateShort(customStart)
                                                                    : 'Select date'}
                                                            </span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setDatePickerMode('to')}
                                                            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-left text-sm text-black transition-colors hover:bg-gray-50 hover:cursor-pointer"
                                                        >
                                                            <span className="block text-xs uppercase tracking-wide text-gray-500">
                                                                To
                                                            </span>
                                                            <span>
                                                                {customEnd
                                                                    ? formatDateShort(customEnd)
                                                                    : 'Select date'}
                                                            </span>
                                                        </button>
                                                    </div>
                                                </div>
                                            )}

                                            {shouldShowResetButton ? (
                                                <>
                                                    <div className="h-px bg-gray-200" />
                                                    <div className="flex justify-end px-4 py-3">
                                                        <button
                                                            type="button"
                                                            onClick={resetDateRange}
                                                            className="rounded-lg px-3 py-2 text-sm font-semibold text-black transition-colors hover:cursor-pointer hover:bg-gray-100"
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
                        </div>

                        <DatePickerModal
                            isOpen={datePickerMode !== null}
                            onClose={() => setDatePickerMode(null)}
                            onSelect={handleDateSelect}
                            initialDate={datePickerMode === 'from' ? customStart : customEnd}
                        />

                        <div>
                            <OverviewCards
                                tasksCreated={metrics.summary.tasksCreated}
                                tasksCompleted={metrics.summary.tasksCompleted}
                                avgLeadHours={metrics.summary.avgLeadHours}
                                avgCycleHours={metrics.summary.avgCycleHours}
                            />
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {throughputDateRange ? (
                                <TaskThroughput
                                    tasks={throughputTasks}
                                    dateRange={throughputDateRange}
                                    tasksCreated={metrics.summary.tasksCreated}
                                    tasksCompleted={metrics.summary.tasksCompleted}
                                    isLoading={isThroughputLoading}
                                    error={throughputError}
                                />
                            ) : (
                                <div className="rounded-lg border border-gray-200 bg-white p-5">
                                    <div className="text-sm text-gray-500">
                                        Loading throughput data…
                                    </div>
                                </div>
                            )}

                            <div className="h-120 overflow-hidden rounded-lg border border-gray-200 bg-white p-5">
                                <ProjectBreakdown
                                    projects={projects}
                                    workspaceId={numericWorkspaceId}
                                />
                            </div>
                        </div>

                        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
                            <PerformanceOverview
                                workspaceId={canLoadPerformance ? numericWorkspaceId : null}
                                data={data}
                                isLoading={isLoading}
                                error={error}
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
