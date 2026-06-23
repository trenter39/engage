export const PRIORITY_STYLES: Record<'none' | 'low' | 'medium' | 'high', string> = {
    none: 'bg-gray-100 text-gray-600',
    low: 'bg-green-100 text-green-700',
    medium: 'bg-yellow-100 text-yellow-700',
    high: 'bg-red-100 text-red-700',
};

export const STATUS_BADGE_STYLES: Record<string, string> = {
    todo: 'bg-slate-100 text-slate-700',
    in_progress: 'bg-blue-100 text-blue-700',
    done: 'bg-green-100 text-green-700',
};

export const BUTTON_STYLES = {
    primary:
        'bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
    secondary:
        'bg-gray-200 hover:bg-gray-300 text-gray-900 font-medium py-2 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
    danger: 'bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
};

export const DROPDOWN_TRIGGER_STYLES =
    'inline-flex items-center justify-between gap-2 rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-900 transition-colors hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed';

export const DROPDOWN_CONTENT_STYLES =
    'z-50 mt-1 w-44 overflow-hidden rounded-lg border border-gray-200 bg-white p-1 shadow-lg';

export const DROPDOWN_ITEM_STYLES =
    'rounded-lg px-3 py-2 text-sm text-gray-800 outline-none transition-colors hover:cursor-pointer hover:bg-gray-100 focus:bg-gray-100';
