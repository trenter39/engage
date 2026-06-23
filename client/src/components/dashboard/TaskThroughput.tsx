import { useMemo } from 'react';
import { CircleDotDashed } from 'lucide-react';
import { BarChart } from '@tremor/react';

type PresetDateRange =
    | 'this-week'
    | 'last-week'
    | 'this-month'
    | 'last-month'
    | 'this-year'
    | 'last-year';

type CustomDateRange = {
    start: string;
    end: string;
};

export type TaskThroughputDateRange = PresetDateRange | CustomDateRange;

type ThroughputTask = {
    createdAt: string;
    completedAt?: string | null;
    resolvedAt?: string | null;
    status?: string;
};

type Props = {
    tasks: ThroughputTask[];
    dateRange: TaskThroughputDateRange;
    tasksCreated?: number;
    tasksCompleted?: number;
    isLoading?: boolean;
    error?: string | null;
};

type BucketMode = 'day' | 'week' | 'month';

type Bucket = {
    label: string;
    Created: number;
    Completed: number;
    start: Date;
    end: Date;
};

type TooltipPayloadItem = {
    name: string;
    value: number;
    payload: Record<string, unknown>;
};

type TooltipProps = {
    active?: boolean;
    label?: string | number;
    payload?: TooltipPayloadItem[];
};

const ThroughputTooltip = ({ active, label, payload }: TooltipProps) => {
    if (!active || !payload || payload.length === 0) return null;

    const rows = payload
        .filter((entry) => typeof entry.value === 'number' || typeof entry.value === 'string')
        .map((entry) => ({
            name: entry.name ?? '',
            value: typeof entry.value === 'number' ? entry.value : Number(entry.value),
        }))
        .filter((entry) => Number.isFinite(entry.value));

    if (rows.length === 0) return null;

    return (
        <div className="min-w-48 rounded-lg border border-gray-200 bg-white shadow-xl backdrop-blur-sm">
            <div className="border-b border-gray-100 pb-1">
                <div className="text-sm font-semibold text-black px-3 py-2">
                    {String(label ?? '')}
                </div>
            </div>
            <div className="space-y-2 px-3 py-2">
                {rows.map((row) => {
                    const isCreated = row.name === 'Created';
                    const dotClass = isCreated ? 'bg-indigo-500' : 'bg-blue-500';

                    return (
                        <div
                            key={row.name}
                            className="flex items-center justify-between gap-4 text-sm"
                        >
                            <div className="flex items-center gap-2 text-gray-600">
                                <span className={`h-2.5 w-2.5 rounded-full ${dotClass}`} />
                                <span>{row.name}</span>
                            </div>
                            <span className="font-semibold tabular-nums text-gray-900">
                                {new Intl.NumberFormat('en-US').format(row.value)}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const dayLabelFormatter = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
});

const monthLabelFormatter = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
});

const shortDayFormatter = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
});

const rangeFormatter = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
});

const toStartOfDay = (date: Date): Date => {
    const next = new Date(date);
    next.setHours(0, 0, 0, 0);
    return next;
};

const toEndOfDay = (date: Date): Date => {
    const next = new Date(date);
    next.setHours(23, 59, 59, 999);
    return next;
};

const addDays = (date: Date, days: number): Date => {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
};

const getStartOfWeekMonday = (date: Date): Date => {
    const next = toStartOfDay(date);
    const mondayOffset = (next.getDay() + 6) % 7;
    next.setDate(next.getDate() - mondayOffset);
    return next;
};

const daysBetweenInclusive = (start: Date, end: Date): number => {
    const normalizedStart = toStartOfDay(start).getTime();
    const normalizedEnd = toStartOfDay(end).getTime();
    return Math.max(1, Math.floor((normalizedEnd - normalizedStart) / MS_PER_DAY) + 1);
};

const getBucketMode = (dateRange: TaskThroughputDateRange): BucketMode => {
    if (typeof dateRange === 'string') {
        if (dateRange === 'this-week' || dateRange === 'last-week') {
            return 'day';
        }

        if (dateRange === 'this-month' || dateRange === 'last-month') {
            return 'week';
        }

        return 'month';
    }

    const start = new Date(dateRange.start);
    const end = new Date(dateRange.end);
    const spanDays = daysBetweenInclusive(start, end);

    if (spanDays <= 7) return 'day';
    if (spanDays <= 31) return 'week';
    return 'month';
};

const resolveDateRange = (
    dateRange: TaskThroughputDateRange
): { start: Date; end: Date; mode: BucketMode; label: string } => {
    const today = toStartOfDay(new Date());

    if (typeof dateRange === 'string') {
        const mondayStart = getStartOfWeekMonday(today);

        if (dateRange === 'this-week') {
            return {
                start: mondayStart,
                end: addDays(mondayStart, 6),
                mode: 'day',
                label: 'This week',
            };
        }

        if (dateRange === 'last-week') {
            const start = addDays(mondayStart, -7);
            return {
                start,
                end: addDays(start, 6),
                mode: 'day',
                label: 'Last week',
            };
        }

        if (dateRange === 'this-month') {
            return {
                start: new Date(today.getFullYear(), today.getMonth(), 1),
                end: new Date(today.getFullYear(), today.getMonth() + 1, 0),
                mode: 'week',
                label: 'This month',
            };
        }

        if (dateRange === 'last-month') {
            return {
                start: new Date(today.getFullYear(), today.getMonth() - 1, 1),
                end: new Date(today.getFullYear(), today.getMonth(), 0),
                mode: 'week',
                label: 'Last month',
            };
        }

        if (dateRange === 'this-year') {
            return {
                start: new Date(today.getFullYear(), 0, 1),
                end: new Date(today.getFullYear(), 11, 31),
                mode: 'month',
                label: 'This year',
            };
        }

        return {
            start: new Date(today.getFullYear() - 1, 0, 1),
            end: new Date(today.getFullYear() - 1, 11, 31),
            mode: 'month',
            label: 'Last year',
        };
    }

    const start = toStartOfDay(new Date(dateRange.start));
    const end = toEndOfDay(new Date(dateRange.end));
    const mode = getBucketMode(dateRange);

    return {
        start,
        end,
        mode,
        label: `${rangeFormatter.format(start)} - ${rangeFormatter.format(end)}`,
    };
};

const buildBuckets = (start: Date, end: Date, mode: BucketMode): Bucket[] => {
    const buckets: Bucket[] = [];
    const startDay = toStartOfDay(start);
    const endDay = toEndOfDay(end);

    if (mode === 'day') {
        const count = daysBetweenInclusive(startDay, endDay);

        for (let index = 0; index < count; index += 1) {
            const bucketStart = addDays(startDay, index);
            buckets.push({
                label: dayLabelFormatter.format(bucketStart),
                Created: 0,
                Completed: 0,
                start: bucketStart,
                end: toEndOfDay(bucketStart),
            });
        }

        return buckets;
    }

    if (mode === 'week') {
        const count = Math.max(1, Math.ceil(daysBetweenInclusive(startDay, endDay) / 7));

        for (let index = 0; index < count; index += 1) {
            const bucketStart = addDays(startDay, index * 7);
            const bucketEnd = toEndOfDay(
                new Date(Math.min(addDays(bucketStart, 6).getTime(), endDay.getTime()))
            );
            buckets.push({
                label:
                    bucketStart.getMonth() === bucketEnd.getMonth() &&
                    bucketStart.getFullYear() === bucketEnd.getFullYear()
                        ? `${shortDayFormatter.format(bucketStart)} - ${bucketEnd.getDate()}`
                        : `${shortDayFormatter.format(bucketStart)} - ${shortDayFormatter.format(bucketEnd)}`,
                Created: 0,
                Completed: 0,
                start: bucketStart,
                end: bucketEnd,
            });
        }

        return buckets;
    }

    const monthCount =
        (endDay.getFullYear() - startDay.getFullYear()) * 12 +
        (endDay.getMonth() - startDay.getMonth()) +
        1;

    for (let index = 0; index < monthCount; index += 1) {
        const bucketStart = new Date(startDay.getFullYear(), startDay.getMonth() + index, 1);
        const bucketEnd = toEndOfDay(
            new Date(bucketStart.getFullYear(), bucketStart.getMonth() + 1, 0)
        );
        buckets.push({
            label: monthLabelFormatter.format(bucketStart),
            Created: 0,
            Completed: 0,
            start: bucketStart,
            end: bucketEnd,
        });
    }

    return buckets;
};

const getBucketIndex = (date: Date, start: Date, mode: BucketMode): number => {
    const normalizedDate = toStartOfDay(date).getTime();
    const normalizedStart = toStartOfDay(start).getTime();

    if (normalizedDate < normalizedStart) {
        return -1;
    }

    const diffDays = Math.floor((normalizedDate - normalizedStart) / MS_PER_DAY);

    if (mode === 'day') {
        return diffDays;
    }

    if (mode === 'week') {
        return Math.floor(diffDays / 7);
    }

    return (date.getFullYear() - start.getFullYear()) * 12 + (date.getMonth() - start.getMonth());
};

const parseTaskDate = (value: string | null | undefined): Date | null => {
    if (!value) return null;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const TaskThroughput = ({
    tasks,
    dateRange,
    tasksCreated,
    tasksCompleted,
    isLoading,
    error,
}: Props) => {
    const chart = useMemo(() => {
        const resolvedRange = resolveDateRange(dateRange);
        const buckets = buildBuckets(resolvedRange.start, resolvedRange.end, resolvedRange.mode);

        for (const task of tasks) {
            const createdAt = parseTaskDate(task.createdAt);
            if (createdAt && createdAt >= resolvedRange.start && createdAt <= resolvedRange.end) {
                const bucketIndex = getBucketIndex(
                    createdAt,
                    resolvedRange.start,
                    resolvedRange.mode
                );
                if (bucketIndex >= 0 && bucketIndex < buckets.length) {
                    buckets[bucketIndex].Created += 1;
                }
            }

            const completedAt = parseTaskDate(task.resolvedAt ?? null);
            if (
                completedAt &&
                completedAt >= resolvedRange.start &&
                completedAt <= resolvedRange.end
            ) {
                const bucketIndex = getBucketIndex(
                    completedAt,
                    resolvedRange.start,
                    resolvedRange.mode
                );
                if (bucketIndex >= 0 && bucketIndex < buckets.length) {
                    buckets[bucketIndex].Completed += 1;
                }
            }
        }

        return {
            data: buckets,
            label: resolvedRange.label,
        };
    }, [dateRange, tasks]);

    return (
        <div className="rounded-lg border border-gray-200 bg-white p-5">
            <div className="mb-6 space-y-3">
                <div>
                    <div className="flex items-center gap-2">
                        <CircleDotDashed size={14} />
                        <span className="font-semibold text-black">Task throughput</span>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                        Rate of task creation and completion over time
                    </div>
                </div>
                <div className="grid gap-3 grid-cols-2 text-xs mt-3">
                    <div className="bg-white rounded-lg border border-gray-200 px-3 py-2">
                        <div className="flex items-center gap-2">
                            <div className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
                            <div className="text-xs text-gray-500">Created</div>
                        </div>
                        <div className="mt-0.5 text-sm leading-none font-semibold text-black">
                            {tasksCreated} tasks
                        </div>
                    </div>

                    <div className="bg-white rounded-lg border border-gray-200 px-3 py-2">
                        <div className="flex items-center gap-2">
                            <div className="h-2.5 w-2.5 rounded-full bg-sky-500" />
                            <div className="text-xs text-gray-500">Completed</div>
                        </div>
                        <div className="mt-0.5 text-sm leading-none font-semibold text-black">
                            {tasksCompleted} tasks
                        </div>
                    </div>
                </div>
            </div>

            {isLoading ? (
                <div className="flex h-72 items-center justify-center text-sm text-gray-500">
                    Loading task throughput…
                </div>
            ) : error ? (
                <div className="flex h-72 items-center justify-center text-sm text-gray-500">
                    {error}
                </div>
            ) : chart.data.length === 0 ? (
                <div className="flex h-72 items-center justify-center text-sm text-gray-500">
                    No task activity in this range
                </div>
            ) : (
                <BarChart
                    className="h-72 text-sm"
                    data={chart.data}
                    index="label"
                    categories={['Created', 'Completed']}
                    colors={['indigo', 'sky']}
                    valueFormatter={(value) => new Intl.NumberFormat('en-US').format(value)}
                    showLegend={false}
                    customTooltip={(props: Record<string, unknown>) => (
                        <ThroughputTooltip {...(props as unknown as TooltipProps)} />
                    )}
                    showXAxis
                    showYAxis
                    showGridLines
                    yAxisWidth={28}
                />
            )}
        </div>
    );
};

export default TaskThroughput;
