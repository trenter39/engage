export function getDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDateDisplay(dateString: string): string {
  const date = new Date(`${dateString}T00:00:00Z`);
  const formatter = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  return formatter.format(date);
}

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

export function getTomorrow(): { dateString: string; display: string } {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dateString = getDateString(tomorrow);
  const display = formatDateDisplay(dateString);
  return { dateString, display };
}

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

export function getInOneWeek(): { dateString: string; display: string } {
  const oneWeekFromToday = new Date();
  oneWeekFromToday.setDate(oneWeekFromToday.getDate() + 7);
  const dateString = getDateString(oneWeekFromToday);
  const display = formatDateDisplay(dateString);
  return { dateString, display };
}