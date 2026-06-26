import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ChevronDown, Hash } from 'lucide-react';
import { DonutChart, List, ListItem } from '@tremor/react';

import { ProjectBreakdownTooltip } from './tooltips/ProjectBreakdownTooltip';
import type {
    ProjectBreakdownProps,
    MetricKey,
    MetricSection,
    ProjectChartRow,
    SummaryRow,
} from './types';

const metricLabels: Record<MetricKey, string> = {
    Created: 'Created tasks',
    Completed: 'Completed tasks',
    Open: 'Open tasks',
    Overdue: 'Overdue tasks',
};

const metricSections: MetricSection[] = [
    {
        label: 'Date range',
        options: ['Created', 'Completed'],
    },
    {
        label: 'No date range',
        options: ['Open', 'Overdue'],
    },
];

const palette = [
    { color: 'indigo', dotClass: 'bg-indigo-500' },
    { color: 'sky', dotClass: 'bg-sky-500' },
    { color: 'emerald', dotClass: 'bg-emerald-500' },
    { color: 'amber', dotClass: 'bg-amber-500' },
    { color: 'rose', dotClass: 'bg-rose-500' },
    { color: 'violet', dotClass: 'bg-violet-500' },
    { color: 'teal', dotClass: 'bg-teal-500' },
    { color: 'orange', dotClass: 'bg-orange-500' },
    { color: 'cyan', dotClass: 'bg-cyan-500' },
    { color: 'fuchsia', dotClass: 'bg-fuchsia-500' },
];

const formatNumber = new Intl.NumberFormat('en-US');

export const ProjectBreakdown = ({ projects, workspaceId }: ProjectBreakdownProps) => {
    const [selectedMetric, setSelectedMetric] = useState<MetricKey>('Open');
    const navigate = useNavigate();

    const chartData = useMemo<ProjectChartRow[]>(() => {
        return [...projects]
            .sort((a, b) =>
                a.projectName.localeCompare(b.projectName, 'en-US', { sensitivity: 'base' })
            )
            .map((project) => {
                const completed = Number.isFinite(project.tasksCompleted)
                    ? project.tasksCompleted
                    : 0;
                const open = Number.isFinite(project.openTasks) ? project.openTasks : 0;
                const overdue = Number.isFinite(project.overdueTasks) ? project.overdueTasks : 0;
                const created = Number.isFinite(project.tasksCreated)
                    ? project.tasksCreated
                    : completed + open;
                const avgCycleHours = Number.isFinite(project.avgCycleHours)
                    ? project.avgCycleHours
                    : 0;

                return {
                    projectId: project.projectId,
                    projectName: project.projectName,
                    Completed: Math.max(0, completed),
                    Open: Math.max(0, open),
                    Overdue: Math.max(0, overdue),
                    Created: Math.max(0, created),
                    avgCycleHours: Math.max(0, avgCycleHours),
                };
            });
    }, [projects]);

    const selectedSummary = useMemo(() => {
        const total = chartData.reduce((sum, project) => sum + project[selectedMetric], 0);

        const items: SummaryRow[] = chartData
            .map((project, index) => {
                const value = project[selectedMetric];
                const paletteEntry = palette[index % palette.length];
                return {
                    ...project,
                    color: paletteEntry.color,
                    dotClass: paletteEntry.dotClass,
                    value,
                    percentage: total > 0 ? (value / total) * 100 : 0,
                };
            })
            .sort((a, b) => {
                if (b.value !== a.value) return b.value - a.value;
                return a.projectName.localeCompare(b.projectName, 'en-US', { sensitivity: 'base' });
            });

        return { total, items };
    }, [chartData, selectedMetric]);

    const hasProjects = chartData.length > 0;
    const hasData = selectedSummary.total > 0;

    return (
        <div className="flex h-full min-h-0 flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <div className="flex items-center gap-2">
                        <Hash size={14} />
                        <span className="font-semibold text-black">Project breakdown</span>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                        Summary distribution across all projects
                    </div>
                </div>

                <DropdownMenu.Root>
                    <DropdownMenu.Trigger asChild>
                        <button className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-black hover:bg-gray-50">
                            {metricLabels[selectedMetric]}
                            <ChevronDown size={14} className="text-gray-500" />
                        </button>
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Portal>
                        <DropdownMenu.Content
                            sideOffset={6}
                            align="end"
                            className="z-20 w-48 overflow-hidden rounded-xl border border-gray-200 bg-white p-1 shadow-xl"
                        >
                            {metricSections.map((section, sectionIndex) => (
                                <div key={section.label}>
                                    {sectionIndex > 0 ? (
                                        <DropdownMenu.Separator className="my-1 h-px bg-gray-200" />
                                    ) : null}
                                    <DropdownMenu.Label className="px-3 py-1 text-[12px] font-semibold text-gray-400">
                                        {section.label}
                                    </DropdownMenu.Label>
                                    {section.options.map((metric) => (
                                        <DropdownMenu.Item
                                            key={metric}
                                            onSelect={() => setSelectedMetric(metric)}
                                            className="cursor-pointer rounded-md px-3 py-2 text-sm outline-none hover:cursor-pointer hover:bg-gray-100 focus:bg-gray-100"
                                        >
                                            {metricLabels[metric]}
                                        </DropdownMenu.Item>
                                    ))}
                                </div>
                            ))}
                        </DropdownMenu.Content>
                    </DropdownMenu.Portal>
                </DropdownMenu.Root>
            </div>

            <div className="flex items-center justify-center">
                {!hasProjects ? (
                    <div className="flex h-40 items-center justify-center">
                        <div className="max-w-sm p-6 text-center">
                            <span className="mb-2 text-sm font-medium">
                                Your workspace does not have any projects yet
                            </span>
                            <p className="mt-1 text-xs">There is nothing to summarize.</p>
                        </div>
                    </div>
                ) : hasData ? (
                    <DonutChart
                        className="h-40"
                        data={selectedSummary.items}
                        index="projectName"
                        category="value"
                        colors={selectedSummary.items.map((item) => item.color)}
                        variant="donut"
                        valueFormatter={(value) => formatNumber.format(value)}
                        label={formatNumber.format(selectedSummary.total)}
                        showLabel
                        showTooltip
                        customTooltip={ProjectBreakdownTooltip}
                    />
                ) : (
                    <div className="flex h-40 items-center justify-center">
                        <div className="flex h-32 w-32 items-center justify-center rounded-full border-8 border-gray-200 bg-white">
                            <div className="text-center">
                                <div className="text-2xl font-semibold text-gray-500">0</div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {hasProjects ? (
                <div className="h-auto overflow-auto pr-1">
                    <List className="space-y-1">
                        {selectedSummary.items.map((item) => (
                            <ListItem
                                key={item.projectId}
                                className="cursor-pointer rounded-md px-3 py-2 transition-colors hover:bg-gray-50"
                                onClick={() => {
                                    if (workspaceId) {
                                        navigate(
                                            `/workspace/${workspaceId}/project/${item.projectId}`
                                        );
                                    }
                                }}
                            >
                                <div className="flex min-w-0 items-center gap-2">
                                    <span
                                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.dotClass}`}
                                    />
                                    <span className="truncate text-sm text-gray-700">
                                        {item.projectName}
                                    </span>
                                </div>
                                <div className="whitespace-nowrap text-sm font-medium text-gray-900">
                                    {formatNumber.format(item.value)}{' '}
                                    {item.value === 1 ? 'task' : 'tasks'}{' '}
                                    <span className="text-gray-500">
                                        ({item.percentage.toFixed(1)}%)
                                    </span>
                                </div>
                            </ListItem>
                        ))}
                    </List>
                </div>
            ) : null}
        </div>
    );
};

export default ProjectBreakdown;
