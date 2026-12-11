const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export const getDaysOverdue = (dueDate: string | undefined, today = new Date()) => {
    if (!dueDate) return null;

    const dateParts = dueDate.slice(0, 10).split('-').map(Number);
    if (dateParts.length !== 3 || dateParts.some((part) => !Number.isInteger(part))) {
        return null;
    }

    const [year, month, day] = dateParts;
    const dueDateUtc = Date.UTC(year, month - 1, day);
    const parsedDueDate = new Date(dueDateUtc);
    if (
        parsedDueDate.getUTCFullYear() !== year ||
        parsedDueDate.getUTCMonth() !== month - 1 ||
        parsedDueDate.getUTCDate() !== day
    ) {
        return null;
    }

    const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
    const daysOverdue = Math.floor((todayUtc - dueDateUtc) / MILLISECONDS_PER_DAY);
    return daysOverdue > 0 ? daysOverdue : null;
};
