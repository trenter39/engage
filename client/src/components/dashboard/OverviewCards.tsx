import { Check, Clock3, Plus, Timer } from 'lucide-react';

import { getMetricDelta } from '../../utils/metricDelta';
import type { WorkspaceSummary } from '../../hooks/useWorkspaceMetrics';

type OverviewCardsProps = {
    summary: WorkspaceSummary;
    previousSummary: WorkspaceSummary | null;
    isComparisonLoading: boolean;
};

const OverviewCards = ({
    summary,
    previousSummary,
    isComparisonLoading,
}: OverviewCardsProps) => {
    const cards = [
        {
            title: 'Tasks created',
            value: summary.tasksCreated.toLocaleString(),
            hasValue: true,
            Icon: Plus,
            iconColor: 'bg-blue-50 text-blue-600',
            delta: getMetricDelta(summary.tasksCreated, previousSummary?.tasksCreated ?? 0, {
                hasPreviousPeriod: previousSummary !== null,
                hasPreviousData: previousSummary !== null,
            }),
        },
        {
            title: 'Tasks completed',
            value: summary.tasksCompleted.toLocaleString(),
            hasValue: true,
            Icon: Check,
            iconColor: 'bg-emerald-50 text-emerald-600',
            delta: getMetricDelta(summary.tasksCompleted, previousSummary?.tasksCompleted ?? 0, {
                hasPreviousPeriod: previousSummary !== null,
                hasPreviousData: previousSummary !== null,
            }),
        },
        {
            title: 'Avg lead (hrs)',
            value:
                summary.leadTimeSampleCount > 0
                    ? summary.avgLeadHours.toFixed(1)
                    : 'No data',
            hasValue: summary.leadTimeSampleCount > 0,
            Icon: Timer,
            iconColor: 'bg-amber-50 text-amber-600',
            delta: getMetricDelta(summary.avgLeadHours, previousSummary?.avgLeadHours ?? 0, {
                lowerIsBetter: true,
                hasCurrentData: summary.leadTimeSampleCount > 0,
                hasPreviousPeriod: previousSummary !== null,
                hasPreviousData: (previousSummary?.leadTimeSampleCount ?? 0) > 0,
            }),
        },
        {
            title: 'Avg cycle (hrs)',
            value:
                summary.cycleTimeSampleCount > 0
                    ? summary.avgCycleHours.toFixed(1)
                    : 'No data',
            hasValue: summary.cycleTimeSampleCount > 0,
            Icon: Clock3,
            iconColor: 'bg-violet-50 text-violet-600',
            delta: getMetricDelta(summary.avgCycleHours, previousSummary?.avgCycleHours ?? 0, {
                lowerIsBetter: true,
                hasCurrentData: summary.cycleTimeSampleCount > 0,
                hasPreviousPeriod: previousSummary !== null,
                hasPreviousData: (previousSummary?.cycleTimeSampleCount ?? 0) > 0,
            }),
        },
    ];

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map(({ title, value, hasValue = true, Icon, iconColor, delta }) => (
                <div
                    key={title}
                    className="rounded-lg border border-gray-200 bg-white p-4 transition-colors"
                >
                    <div className="flex items-center justify-between gap-3">
                        <div className="text-sm font-medium text-gray-600">{title}</div>
                        <div
                            className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${iconColor}`}
                        >
                            <Icon size={17} />
                        </div>
                    </div>
                    <div
                        className={`mt-1 text-xl font-semibold ${
                            hasValue ? 'text-black' : 'text-gray-400'
                        }`}
                    >
                        {value}
                    </div>
                    <div className="mt-2 flex items-center gap-1.5 text-xs">
                        {isComparisonLoading ? (
                            <span className="text-gray-400">Loading comparison…</span>
                        ) : (
                            <>
                                <span
                                    className={
                                        delta.tone === 'positive'
                                            ? 'font-medium text-emerald-700'
                                            : delta.tone === 'negative'
                                              ? 'font-medium text-red-600'
                                              : 'font-medium text-gray-500'
                                    }
                                >
                                    {delta.label}
                                </span>
                                {delta.label !== 'No previous data' && (
                                    <span className="text-gray-400">vs previous period</span>
                                )}
                            </>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
};

export default OverviewCards;
