// Input: new Date('2026-05-08')
// Output: '2026-05-08'
export function getDateString(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

export function getPreviousDateRange(range: { start: string; end: string }) {
    const parseUtcDate = (dateString: string) => {
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
        if (!match) return null;

        const year = Number(match[1]);
        const month = Number(match[2]);
        const day = Number(match[3]);
        const parsed = new Date(0);
        parsed.setUTCHours(0, 0, 0, 0);
        parsed.setUTCFullYear(year, month - 1, day);
        const timestamp = parsed.getTime();

        if (
            parsed.getUTCFullYear() !== year ||
            parsed.getUTCMonth() !== month - 1 ||
            parsed.getUTCDate() !== day
        ) {
            return null;
        }

        return timestamp;
    };

    const start = parseUtcDate(range.start);
    const end = parseUtcDate(range.end);
    if (start === null || end === null || end < start) return null;

    const millisecondsPerDay = 24 * 60 * 60 * 1000;
    const rangeDays = Math.floor((end - start) / millisecondsPerDay) + 1;
    const previousEnd = start - millisecondsPerDay;
    const previousStart = previousEnd - (rangeDays - 1) * millisecondsPerDay;
    const formatUtcDate = (timestamp: number) => {
        const date = new Date(timestamp);
        const year = String(date.getUTCFullYear()).padStart(4, '0');
        const month = String(date.getUTCMonth() + 1).padStart(2, '0');
        const day = String(date.getUTCDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    return {
        start: formatUtcDate(previousStart),
        end: formatUtcDate(previousEnd),
    };
}

// Input: '2026-05-08'
// Output: 'Fri, May 8'
export function formatDateDisplay(dateString: string): string {
    const date = new Date(`${dateString}T00:00:00Z`);
    const formatter = new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
    });
    return formatter.format(date);
}

// Input: '2026-05-08'
// Output: 'May 8, 2026'
export function formatDateShort(dateString: string): string {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return '-';
    const formatter = new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
    return formatter.format(date);
}

// Input: '2026-05-08T14:30:00'
// Output: 'May 8, 2026, 2:30 PM'
export function formatDateTime(dateString: string): string {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return '-';
    const formatter = new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });

    return formatter.format(date);
}

// Output: { dateString: '2026-05-08', display: 'Fri, May 8' }
export function getTomorrow(): { dateString: string; display: string } {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const dateString = getDateString(tomorrow);
    const display = formatDateDisplay(dateString);

    return { dateString, display };
}

// Output: { dateString: '2026-05-15', display: 'Fri, May 15' }
export function getEndOfWeek(): { dateString: string; display: string } {
    const today = new Date();
    const currentDayOfWeek = today.getDay();
    const daysUntilFriday = (5 - currentDayOfWeek + 7) % 7 || 7;

    const friday = new Date(today);
    friday.setDate(friday.getDate() + daysUntilFriday);

    const dateString = getDateString(friday);
    const display = formatDateDisplay(dateString);
    return { dateString, display };
}

// Output: { dateString: '2026-05-15', display: 'Fri, May 15' }
export function getInOneWeek(): { dateString: string; display: string } {
    const oneWeekFromToday = new Date();
    oneWeekFromToday.setDate(oneWeekFromToday.getDate() + 7);
    const dateString = getDateString(oneWeekFromToday);
    const display = formatDateDisplay(dateString);
    return { dateString, display };
}

// Input: '2026-05-08'
// Output: 'May 08'
export function formatMonthDay(dateString: string): string {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return '-';
    const formatter = new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: '2-digit',
    });
    return formatter.format(date);
}
