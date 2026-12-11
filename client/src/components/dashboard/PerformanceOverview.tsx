import { useMemo, useState } from 'react';
import { BarChart } from '@tremor/react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ChevronDown, Clock3, Hash } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { PerformanceOverviewTooltip } from './tooltips/PerformanceOverviewTooltip';

import UserInitials from '../UserInitials';
import { getInitials } from '../../utils/nameUtils';

import type { UserMetric, ProjectMetric, WorkspaceMetrics } from './types';

type PerformanceOverviewProps = {
    workspaceId: number | null;
    data: WorkspaceMetrics | null;
    isLoading: boolean;
    error: string | null;
};

const getMetricValue = <T extends object>(obj: T | null | undefined, key: string): number => {
    if (!obj) return 0;
    const val = (obj as Record<string, unknown>)[key];
    return typeof val === 'number' && isFinite(val) ? val : 0;
};

const hasMetricSamples = (item: UserMetric | ProjectMetric, measure: 'cycle' | 'lead') =>
    measure === 'cycle' ? item.cycleTimeSampleCount > 0 : item.leadTimeSampleCount > 0;

const PerformanceOverview = ({ workspaceId, data, isLoading, error }: PerformanceOverviewProps) => {
    const [dimension, setDimension] = useState<'assignee' | 'project'>('assignee');
    const [measure, setMeasure] = useState<'cycle' | 'lead'>('cycle');

    const navigate = useNavigate();

    const chartKey = measure === 'cycle' ? 'avgCycleHours' : 'avgLeadHours';

    const chartData = useMemo(() => {
        if (!data) return [];
        let result;
        if (dimension === 'assignee') {
            result = data.users
                .filter((item) => hasMetricSamples(item, measure))
                .map((d) => ({
                    name: d.name,
                    [chartKey]: getMetricValue(d, chartKey),
                    tasksCreated: d.tasksCreated,
                    tasksCompleted: d.tasksCompleted,
                    commentsCount: d.commentsCount,
                }));
        } else {
            result = data.projects
                .filter((item) => hasMetricSamples(item, measure))
                .map((d) => ({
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
    }, [data, chartKey, dimension, measure]);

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
            const hasData = hasMetricSamples(user, measure);
            const metricValue = measure === 'cycle' ? user.avgCycleHours : user.avgLeadHours;
            return (
                <button
                    key={user.userId}
                    onClick={() => handleItemClick(item)}
                    className="w-full text-left flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors"
                >
                    <UserInitials
                        initials={getInitials(user.name)}
                        size="xl"
                        avatarColor={user.avatarColor}
                    />
                    <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-gray-900 truncate">
                            {user.name}
                        </div>
                        <div className="text-xs text-gray-500 truncate">
                            Tasks created: {user.tasksCreated} • Tasks completed:{' '}
                            {user.tasksCompleted}
                        </div>
                    </div>
                    <div
                        className={`shrink-0 text-sm font-semibold ${
                            hasData ? 'text-gray-900' : 'text-gray-400'
                        }`}
                    >
                        {hasData ? `${metricValue.toFixed(1)}h` : 'No data'}
                    </div>
                </button>
            );
        } else {
            const project = item as ProjectMetric;
            const hasData = hasMetricSamples(project, measure);
            const metricValue =
                measure === 'cycle' ? project.avgCycleHours : project.avgLeadHours;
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
                    <div
                        className={`shrink-0 text-sm font-semibold ${
                            hasData ? 'text-gray-900' : 'text-gray-400'
                        }`}
                    >
                        {hasData ? `${metricValue.toFixed(1)}h` : 'No data'}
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
                                    className="z-50 w-44 overflow-hidden rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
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
                                    className="z-50 w-44 overflow-hidden rounded-lg border border-gray-200 bg-white p-1 shadow-lg"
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

                <div className="flex">
                    {isLoading ? (
                        <div className="text-sm text-gray-500">Loading…</div>
                    ) : error ? (
                        <div className="text-sm text-red-500">{error}</div>
                    ) : chartData.length === 0 ? (
                        <div className="text-sm text-gray-500">No data</div>
                    ) : (
                        <BarChart
                            className="h-72 text-sm truncate mt-6"
                            data={chartData}
                            tickGap={0}
                            barCategoryGap={
                                chartData.length <= 3
                                    ? `${50 - chartData.length * 5}%`
                                    : '25%'
                            }
                            index="name"
                            categories={[chartKey]}
                            colors={['sky']}
                            yAxisWidth={36}
                            showXAxis
                            showLegend={false}
                            customTooltip={(props: Record<string, unknown>) => (
                                <PerformanceOverviewTooltip
                                    {...props}
                                    dimension={dimension}
                                    measure={measure}
                                />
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
