export function validateID(id: any): number | null {
    const parsed = parseInt(id);
    return isNaN(parsed) ? null : parsed;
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