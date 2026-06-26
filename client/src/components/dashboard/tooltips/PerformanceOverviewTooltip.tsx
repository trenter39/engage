type TooltipPayload = {
    name: string;
    value: number;
    payload: Record<string, unknown>;
};

interface PerformanceOverviewTooltipProps {
    active?: boolean;
    label?: string | number;
    payload?: TooltipPayload[];
    dimension: 'assignee' | 'project';
    measure: 'cycle' | 'lead';
}

const getMetricValue = (obj: Record<string, unknown> | undefined, key: string): number => {
    const val = obj?.[key];
    return typeof val === 'number' && isFinite(val) ? val : 0;
};

export const PerformanceOverviewTooltip = ({
    active,
    label,
    payload,
    dimension,
    measure,
}: PerformanceOverviewTooltipProps) => {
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
