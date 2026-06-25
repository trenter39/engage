export type GetInitials = (name: string | null | undefined, fallback?: string) => string;

export const getInitials: GetInitials = (name, fallback = 'U') => {
    if (!name || typeof name !== 'string') return fallback;

    const trimmed = name.trim();
    if (!trimmed) return fallback;

    return (
        trimmed
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase())
            .join('') || fallback
    );
};
