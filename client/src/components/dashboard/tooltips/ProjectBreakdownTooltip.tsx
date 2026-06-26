export type TooltipPayload = {
    name: string;
    value: number;
    color: string;
    payload: Record<string, unknown>;
};

interface ProjectBreakdownTooltipProps {
    active?: boolean;
    payload?: TooltipPayload[];
    label?: string | number;
}

const formatNumber = new Intl.NumberFormat('en-US');

export const ProjectBreakdownTooltip = ({
    active,
    payload,
    label,
}: ProjectBreakdownTooltipProps) => {
    if (!active || !payload || payload.length === 0) return null;

    const entry = payload[0];
    const projectName = String(label ?? entry?.name ?? '');
    const value = Number(entry?.value ?? 0);
    const colorClass = entry?.color ? `bg-${entry.color}-500` : 'bg-indigo-500';

    return (
        <div className="min-w-44 rounded-lg border border-gray-200 bg-white shadow-xl">
            <div className="px-3 py-2 border-b border-gray-100">
                <div className="text-sm font-semibold text-black">{projectName}</div>
            </div>
            <div className="px-3 py-2">
                <div className="flex items-center justify-between gap-4 text-sm">
                    <div className="flex items-center gap-2 text-gray-600">
                        <span className={`h-2.5 w-2.5 rounded-full ${colorClass}`} />
                        <span>Tasks</span>
                    </div>
                    <div className="font-semibold tabular-nums text-gray-900">
                        {formatNumber.format(value)}
                    </div>
                </div>
            </div>
        </div>
    );
};
