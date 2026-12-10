export const AVATAR_COLORS = ['rose', 'amber', 'emerald', 'sky', 'violet', 'fuchsia'] as const;

export type AvatarColor = (typeof AVATAR_COLORS)[number];

export const isAvatarColor = (value: unknown): value is AvatarColor =>
    AVATAR_COLORS.some((color) => color === value);
