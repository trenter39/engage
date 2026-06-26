export type TooltipPayload = {
    name: string;
    value: number;
    payload: Record<string, unknown>;
};

export type TaskThroughputTooltipProps = {
    active?: boolean;
    label?: string | number;
    payload?: TooltipPayload[];
};

export const TaskThroughputTooltip = ({ active, label, payload }: TaskThroughputTooltipProps) => {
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
