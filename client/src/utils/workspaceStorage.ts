const LAST_WORKSPACE_ID_KEY_PREFIX = 'lastWorkspaceId';

type StoredUser = {
    id?: number | string;
} | null;

const getStoredUser = (): StoredUser => {
    const storedUserRaw = localStorage.getItem('user');
    if (!storedUserRaw) {
        return null;
    }

    try {
        return JSON.parse(storedUserRaw) as StoredUser;
    } catch {
        return null;
    }
};

export const getStoredUserId = () => {
    const storedUser = getStoredUser();
    const userId = Number(storedUser?.id);
    return Number.isNaN(userId) ? null : userId;
};

export const getWorkspaceStorageKey = (userId?: number | null) => {
    if (userId == null) {
        return LAST_WORKSPACE_ID_KEY_PREFIX;
    }

    return `${LAST_WORKSPACE_ID_KEY_PREFIX}:${userId}`;
};

export const getStoredWorkspaceId = (userId?: number | null) => {
    const stored = localStorage.getItem(getWorkspaceStorageKey(userId ?? getStoredUserId()));
    if (!stored) return null;

    const parsed = Number(stored);
    return Number.isNaN(parsed) ? null : parsed;
};

export const setStoredWorkspaceId = (workspaceId: number, userId?: number | null) => {
    localStorage.setItem(getWorkspaceStorageKey(userId ?? getStoredUserId()), String(workspaceId));
};

export const clearStoredWorkspaceId = (userId?: number | null) => {
    localStorage.removeItem(getWorkspaceStorageKey(userId ?? getStoredUserId()));
};
