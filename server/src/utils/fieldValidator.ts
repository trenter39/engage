const MAX_DATABASE_INTEGER = 2_147_483_647;

export function validateID(id: unknown): number | null {
    if (typeof id !== 'string' && typeof id !== 'number') {
        return null;
    }

    if (typeof id === 'string' && !/^\d+$/.test(id)) {
        return null;
    }

    const parsed = Number(id);
    if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > MAX_DATABASE_INTEGER) {
        return null;
    }

    return parsed;
}

export function validateString(value: unknown, fieldName: string): string | null {
    if (typeof value !== 'string') {
        return `Field '${fieldName}' must be a string`;
    }

    if (value.includes('\0')) {
        return `Field '${fieldName}' must not contain null characters`;
    }

    return null;
}

export function validateRequiredFields(
    body: Record<string, unknown>,
    fields: readonly string[]
): string | null {
    for (const field of fields) {
        const value = body[field];

        if (value === undefined || value === null) {
            return `Field '${field}' is required`;
        }

        if (typeof value === 'string' && !value.trim()) {
            return `Field '${field}' is required`;
        }
    }

    return null;
}

export function validateEmail(email: unknown): string | null {
    if (typeof email !== 'string') {
        return "Field 'email' must be a valid email address";
    }

    const trimmedEmail = email.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (/[^\x00-\x7F]/.test(trimmedEmail) || !emailPattern.test(trimmedEmail)) {
        return "Field 'email' must be a valid email address";
    }

    return null;
}

export function validateName(name: unknown): string | null {
    if (typeof name !== 'string') {
        return "Field 'name' must be a string";
    }

    const namePattern = /^[\p{L}\p{M} ]+$/u;
    if (!namePattern.test(name)) {
        return "Field 'name' must contain only letters and spaces";
    }

    return null;
}

export function validateMinLength(
    value: unknown,
    fieldName: string,
    minLength: number
): string | null {
    if (typeof value !== 'string') {
        return `Field '${fieldName}' must be a string`;
    }

    if (value.length < minLength) {
        return `Field '${fieldName}' must be at least ${minLength} characters long`;
    }

    return null;
}

export function validateMaxLength(
    value: unknown,
    fieldName: string,
    maxLength: number
): string | null {
    if (typeof value !== 'string') {
        return `Field '${fieldName}' must be a string`;
    }

    if (value.includes('\0')) {
        return `Field '${fieldName}' must not contain null characters`;
    }

    if (value.length > maxLength) {
        return `Field '${fieldName}' must be at most ${maxLength} characters long`;
    }

    return null;
}
