export const AVATAR_COLOR_OPTIONS = [
    { value: 'rose', label: 'Rose', classes: 'bg-rose-100 text-rose-700', swatch: 'bg-rose-200' },
    {
        value: 'amber',
        label: 'Amber',
        classes: 'bg-amber-100 text-amber-700',
        swatch: 'bg-amber-200',
    },
    {
        value: 'emerald',
        label: 'Emerald',
        classes: 'bg-emerald-100 text-emerald-700',
        swatch: 'bg-emerald-200',
    },
    { value: 'sky', label: 'Sky', classes: 'bg-sky-100 text-sky-700', swatch: 'bg-sky-200' },
    {
        value: 'violet',
        label: 'Violet',
        classes: 'bg-violet-100 text-violet-700',
        swatch: 'bg-violet-200',
    },
    {
        value: 'fuchsia',
        label: 'Fuchsia',
        classes: 'bg-fuchsia-100 text-fuchsia-700',
        swatch: 'bg-fuchsia-200',
    },
] as const;

export type AvatarColor = (typeof AVATAR_COLOR_OPTIONS)[number]['value'];

export const isAvatarColor = (value: unknown): value is AvatarColor =>
    typeof value === 'string' &&
    AVATAR_COLOR_OPTIONS.some((option) => option.value === value);

export const getAvatarColorClasses = (value: unknown): string =>
    AVATAR_COLOR_OPTIONS.find((option) => option.value === value)?.classes ??
    'bg-gray-200 text-gray-800';
