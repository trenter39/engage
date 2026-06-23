import { useMemo, useState } from 'react';
import { BarChart } from '@tremor/react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ChevronDown, Clock3, Hash } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import InitialsCircle from '../InitialsCircle.tsx';
import { getNameInitials } from '../../utils/nameUtils';

type Props = {
    workspaceId: number | null;
    data: WorkspaceMetrics | null;
    isLoading: boolean;
    error: string | null;
};

interface WorkspaceMetrics {
    window: { start: string; end: string; groupBy: 'day' | 'week' | 'month' };
    summary: Record<string, unknown>;
    timeseries: Record<string, unknown>;
    projects: ProjectMetric[];
    users: UserMetric[];
}

interface UserMetric {
    userId: number;
    name: string;
    tasksCreated: number;
    tasksCompleted: number;
    avgCycleHours: number;
    avgLeadHours: number;
    commentsCount: number;
    eventsCount: number;
}

interface ProjectMetric {
    projectId: number;
    projectName: string;
    tasksCreated: number;
    tasksCompleted: number;
    avgCycleHours: number;
    avgLeadHours: number;
    commentsCount: number;
    eventsCount: number;
}

interface TooltipProps {
    active?: boolean;
    label?: string | number;
    payload?: Array<{
        name: string;
        value: number;
        payload: Record<string, unknown>;
    }>;
    dimension: 'assignee' | 'project';
    measure: 'cycle' | 'lead';
}

const getMetricValue = (
    obj: Record<string, unknown> | UserMetric | ProjectMetric,
    key: string
): number => {
    const val = (obj as Record<string, unknown>)?.[key];
    return typeof val === 'number' && isFinite(val) ? val : 0;
};

const CustomTooltip = ({ active, label, payload, dimension, measure }: TooltipProps) => {
    if (!active || !payload || payload.length === 0) return null;

    const data = payload[0].payload as Record<string, unknown>;
    const metricValue = getMetricValue(
        data,
        measure === 'cycle' ? 'avgCycleHours' : 'avgLeadHours'
    );
    const metricLabel = measure === 'cycle' ? 'Cycle Time' : 'Lead Time';
    const tasksCreated = getMetricValue(data, 'tasksCreated');
    const tasksCompleted = getMetricValue(data, 'tasksCompleted');
    const commentsCount = getMetricValue(data, 'commentsCount');

    const tooltipRows = [
        { name: metricLabel, value: `${metricValue.toFixed(1)}h`, dotColor: 'bg-sky-500' },
        ...(dimension === 'assignee'
            ? [
                  { name: 'Created', value: tasksCreated, dotColor: 'bg-indigo-500' },
                  { name: 'Completed', value: tasksCompleted, dotColor: 'bg-blue-500' },
              ]
            : [{ name: 'Comments', value: commentsCount, dotColor: 'bg-indigo-500' }]),
    ];

    return (
        <div className="min-w-48 rounded-lg border border-gray-200 bg-white shadow-xl backdrop-blur-sm">
            <div className="border-b border-gray-100 pb-1">
                <div className="text-sm font-semibold text-black px-3 py-2">
                    {String(label ?? '')}
                </div>
            </div>
            <div className="space-y-2 px-3 py-2">
                {tooltipRows.map((row) => (
                    <div key={row.name} className="flex items-center justify-between gap-4 text-sm">
                        <span className="text-gray-600">{row.name}</span>
                        <span className="font-semibold tabular-nums text-gray-900">
                            {typeof row.value === 'number'
                                ? new Intl.NumberFormat('en-US').format(Math.round(row.value))
                                : row.value}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
};

const PerformanceOverview = ({ workspaceId, data, isLoading, error }: Props) => {
    const [dimension, setDimension] = useState<'assignee' | 'project'>('assignee');
    const [measure, setMeasure] = useState<'cycle' | 'lead'>('cycle');

    const navigate = useNavigate();

    const chartKey = measure === 'cycle' ? 'avgCycleHours' : 'avgLeadHours';

    const chartData = useMemo(() => {
        if (!data) return [];
        let result;
        if (dimension === 'assignee') {
            result = data.users.map((d) => ({
                name: d.name,
                [chartKey]: getMetricValue(d, chartKey),
                tasksCreated: d.tasksCreated,
                tasksCompleted: d.tasksCompleted,
                commentsCount: d.commentsCount,
            }));
        } else {
            result = data.projects.map((d) => ({
                name: d.projectName,
                [chartKey]: getMetricValue(d, chartKey),
                tasksCreated: d.tasksCreated,
                tasksCompleted: d.tasksCompleted,
                commentsCount: d.commentsCount,
            }));
        }
        return result.sort(
            (a, b) =>
                (b[chartKey as keyof typeof a] as number) -
                (a[chartKey as keyof typeof a] as number)
        );
    }, [data, chartKey, dimension]);

    const listItems = useMemo(() => {
        if (!data) return [];
        const items = dimension === 'assignee' ? data.users : data.projects;
        return items.sort((a, b) => getMetricValue(b, chartKey) - getMetricValue(a, chartKey));
    }, [data, dimension, chartKey]);

    const handleItemClick = (item: UserMetric | ProjectMetric) => {
        if (!workspaceId) return;
        if (dimension === 'assignee') {
            navigate(`/workspace/${workspaceId}/members/${(item as UserMetric).userId}/tasks`);
            return;
        }
        if (dimension === 'project') {
            navigate(`/workspace/${workspaceId}/project/${(item as ProjectMetric).projectId}`);
            return;
        }
    };

    const renderListItem = (item: UserMetric | ProjectMetric) => {
        if (dimension === 'assignee') {
            const user = item as UserMetric;
            return (
                <button
                    key={user.userId}
                    onClick={() => handleItemClick(item)}
                    className="w-full text-left flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors"
                >
                    <InitialsCircle initials={getNameInitials(user.name)} />
                    <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-gray-900 truncate">
                            {user.name}
                        </div>
                        <div className="text-xs text-gray-500 truncate">
                            Tasks created: {user.tasksCreated} • Tasks completed:{' '}
                            {user.tasksCompleted}
                        </div>
                    </div>
                    <div className="text-sm font-semibold text-gray-900 shrink-0">
                        {measure === 'cycle'
                            ? user.avgCycleHours.toFixed(1)
                            : user.avgLeadHours.toFixed(1)}
                        h
                    </div>
                </button>
            );
        } else {
            const project = item as ProjectMetric;
            return (
                <button
                    key={project.projectId}
                    onClick={() => handleItemClick(item)}
                    className="w-full text-left flex items-center gap-3 p-2 rounded hover:bg-gray-50 transition-colors"
                >
                    <Hash size={15} />
                    <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-gray-900 truncate">
                            {project.projectName}
                        </div>
                        <div className="text-xs text-gray-500 truncate">
                            Comments: {project.commentsCount}
                        </div>
                    </div>
                    <div className="text-sm font-semibold text-gray-900 shrink-0">
                        {measure === 'cycle'
                            ? project.avgCycleHours.toFixed(1)
                            : project.avgLeadHours.toFixed(1)}
                        h
                    </div>
                </button>
            );
        }
    };

    return (
        <div className="flex flex-col lg:flex-row h-full gap-4">
            {/* Chart section */}
            <div className="flex-1 flex flex-col p-5">
                <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                    <div>
                        <div className="flex items-center gap-2">
                            <Clock3 size={15} />
                            <span className="font-semibold text-black">Performance overview</span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                            Lead and cycle time metrics across members and projects
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <DropdownMenu.Root>
                            <DropdownMenu.Trigger asChild>
                                <button
                                    type="button"
                                    className="inline-flex items-center justify-between gap-2 rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-900 transition-colors hover:bg-gray-50"
                                >
                                    <span>{measure === 'cycle' ? 'Cycle Time' : 'Lead Time'}</span>
                                    <ChevronDown size={14} className="text-gray-500" />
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
                                            { value: 'cycle', label: 'Cycle Time' },
                                            { value: 'lead', label: 'Lead Time' },
                                        ] as const
                                    ).map((option) => (
                                        <DropdownMenu.Item
                                            key={option.value}
                                            onSelect={() => setMeasure(option.value)}
                                            className="rounded-lg px-3 py-2 text-sm text-gray-800 outline-none transition-colors hover:cursor-pointer hover:bg-gray-100 focus:bg-gray-100"
                                        >
                                            <span>{option.label}</span>
                                        </DropdownMenu.Item>
                                    ))}
                                </DropdownMenu.Content>
                            </DropdownMenu.Portal>
                        </DropdownMenu.Root>

                        <DropdownMenu.Root>
                            <DropdownMenu.Trigger asChild>
                                <button
                                    type="button"
                                    className="inline-flex items-center justify-between gap-2 rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-900 transition-colors hover:bg-gray-50"
                                >
                                    <span>{dimension === 'assignee' ? 'Members' : 'Projects'}</span>
                                    <ChevronDown size={14} className="text-gray-500" />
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
                                            { value: 'assignee', label: 'Members' },
                                            { value: 'project', label: 'Projects' },
                                        ] as const
                                    ).map((option) => (
                                        <DropdownMenu.Item
                                            key={option.value}
                                            onSelect={() => setDimension(option.value)}
                                            className="rounded-lg px-3 py-2 text-sm text-gray-800 outline-none transition-colors hover:cursor-pointer hover:bg-gray-100 focus:bg-gray-100"
                                        >
                                            <span>{option.label}</span>
                                        </DropdownMenu.Item>
                                    ))}
                                </DropdownMenu.Content>
                            </DropdownMenu.Portal>
                        </DropdownMenu.Root>
                    </div>
                </div>

                <div className="flex mt-6">
                    {isLoading ? (
                        <div className="text-sm text-gray-500">Loading…</div>
                    ) : error ? (
                        <div className="text-sm text-red-500">{error}</div>
                    ) : chartData.length === 0 ? (
                        <div className="text-sm text-gray-500">No data</div>
                    ) : (
                        <BarChart
                            className="h-72 text-sm truncate"
                            data={chartData}
                            tickGap={0}
                            barCategoryGap="25%"
                            index="name"
                            categories={[chartKey]}
                            colors={['sky']}
                            yAxisWidth={36}
                            showXAxis
                            showLegend={false}
                            customTooltip={(props: Record<string, unknown>) => (
                                <CustomTooltip {...props} dimension={dimension} measure={measure} />
                            )}
                        />
                    )}
                </div>
            </div>

            {/* List section */}
            <div className="w-full h-auto lg:w-120 lg:border-l border-gray-200 p-4 bg-white overflow-auto">
                <div className="space-y-1">
                    {listItems.length === 0 ? (
                        <div className="text-sm text-gray-500">
                            No {dimension === 'assignee' ? 'members' : 'projects'} with performance
                            data
                        </div>
                    ) : (
                        listItems.map((item) => renderListItem(item))
                    )}
                </div>
            </div>
        </div>
    );
};

export default PerformanceOverview;
