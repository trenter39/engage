export type MetricDeltaTone = 'positive' | 'negative' | 'neutral';

export type MetricDelta = {
    label: string;
    direction: 'up' | 'down' | 'flat' | 'none';
    tone: MetricDeltaTone;
};

type MetricDeltaOptions = {
    lowerIsBetter?: boolean;
    hasCurrentData?: boolean;
    hasPreviousPeriod?: boolean;
    hasPreviousData?: boolean;
};

export const getMetricDelta = (
    current: number,
    previous: number,
    {
        lowerIsBetter = false,
        hasCurrentData = true,
        hasPreviousPeriod = true,
        hasPreviousData = true,
    }: MetricDeltaOptions = {}
): MetricDelta => {
    if (!hasCurrentData) {
        return { label: 'No data', direction: 'none', tone: 'neutral' };
    }

    if (!hasPreviousPeriod) {
        return { label: 'No previous data', direction: 'none', tone: 'neutral' };
    }

    if (!hasPreviousData) {
        return { label: 'New', direction: 'none', tone: 'neutral' };
    }

    if (previous === 0) {
        if (current === 0) {
            return { label: '0%', direction: 'flat', tone: 'neutral' };
        }

        const direction = current > 0 ? 'up' : 'down';
        const isPositive = lowerIsBetter ? direction === 'down' : direction === 'up';
        return {
            label: 'New',
            direction,
            tone: isPositive ? 'positive' : 'negative',
        };
    }

    const change = ((current - previous) / Math.abs(previous)) * 100;
    const roundedChange = Math.round(Math.abs(change));
    if (roundedChange === 0) {
        return { label: '0%', direction: 'flat', tone: 'neutral' };
    }

    const direction = change > 0 ? 'up' : 'down';
    const isPositive = lowerIsBetter ? direction === 'down' : direction === 'up';

    return {
        label: `${direction === 'up' ? '↑' : '↓'} ${roundedChange}%`,
        direction,
        tone: isPositive ? 'positive' : 'negative',
    };
};
