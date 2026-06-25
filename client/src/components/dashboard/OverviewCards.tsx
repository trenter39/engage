type OverviewCardsProps = {
    tasksCreated: number;
    tasksCompleted: number;
    avgLeadHours: number;
    avgCycleHours: number;
};

export const OverviewCards = ({
    tasksCreated,
    tasksCompleted,
    avgLeadHours,
    avgCycleHours,
}: OverviewCardsProps) => {
    const card = (title: string, value: string | number) => (
        <div className="p-4 border border-gray-200 rounded-lg bg-white transition-colors">
            <div className="text-sm font-medium text-gray-600">{title}</div>
            <div className="text-xl font-semibold mt-1 text-black">{value}</div>
        </div>
    );

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {card('Tasks created', Number(tasksCreated))}
            {card('Tasks completed', Number(tasksCompleted))}
            {card('Avg lead (hrs)', avgLeadHours.toFixed(1))}
            {card('Avg cycle (hrs)', avgCycleHours.toFixed(1))}
        </div>
    );
};

export default OverviewCards;
