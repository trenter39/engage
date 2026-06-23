export interface ValidationRule {
    required?: boolean;
    minLength?: number;
    maxLength?: number;
    pattern?: RegExp;
    custom?: (value: unknown) => string | null;
    type?: 'email' | 'url' | 'number' | 'string';
}

export function validateField(
    value: unknown,
    fieldName: string,
    rules: ValidationRule
): string | null {
    if (rules.required) {
        if (value === undefined || value === null) {
            return `Field '${fieldName}' is required`;
        }
        if (typeof value === 'string' && !value.trim()) {
            return `Field '${fieldName}' is required`;
        }
        if (Array.isArray(value) && value.length === 0) {
            return `Field '${fieldName}' is required`;
        }
    }

    if (
        !rules.required &&
        (value === null || value === undefined || (typeof value === 'string' && !value.trim()))
    ) {
        return null;
    }

    if (rules.type === 'email') {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (typeof value === 'string' && !emailRegex.test(value)) {
            return `Field '${fieldName}' must be a valid email address`;
        }
    }

    if (rules.type === 'url') {
        try {
            new URL(String(value));
        } catch {
            return `Field '${fieldName}' must be a valid URL`;
        }
    }

    if (rules.type === 'number') {
        const num = Number(value);
        if (isNaN(num)) {
            return `Field '${fieldName}' must be a number`;
        }
    }

    if (typeof value === 'string') {
        if (rules.minLength && value.length < rules.minLength) {
            return `Field '${fieldName}' must be at least ${rules.minLength} characters`;
        }
        if (rules.maxLength && value.length > rules.maxLength) {
            return `Field '${fieldName}' must be at most ${rules.maxLength} characters`;
        }
    }

    if (rules.pattern && typeof value === 'string') {
        if (!rules.pattern.test(value)) {
            return `Field '${fieldName}' has invalid format`;
        }
    }

    if (rules.custom) {
        return rules.custom(value);
    }

    return null;
}

export function validateFields(
    data: Record<string, unknown>,
    rules: Record<string, ValidationRule>
): Record<string, string> {
    const errors: Record<string, string> = {};

    for (const [fieldName, fieldRules] of Object.entries(rules)) {
        const error = validateField(data[fieldName], fieldName, fieldRules);
        if (error) {
            errors[fieldName] = error;
        }
    }

    return errors;
}

export function isValid(errors: Record<string, string>): boolean {
    return Object.keys(errors).length === 0;
}

export function getFirstError(errors: Record<string, string>): string | null {
    const messages = Object.values(errors);
    return messages.length > 0 ? messages[0] : null;
}
