import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../db/db';
import { users } from '../db/schema';
import { JWT_SECRET, JWT_EXPIRES_IN, NODE_ENV } from '../config/conf';
import {
    ok,
    noContent,
    badRequest,
    unauthorized,
    conflict,
    internalServerError,
} from '../utils/httpResponses';
import {
    validateEmail,
    validateMaxLength,
    validateMinLength,
    validateRequiredFields,
} from '../utils/fieldValidator';

const setAuthCookie = (res: Response, token: string): void => {
    const maxAge = 7 * 24 * 60 * 60 * 1000;
    res.cookie('token', token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: NODE_ENV === 'production',
        maxAge,
    });
};

const clearAuthCookie = (res: Response): void => {
    res.clearCookie('token', {
        httpOnly: true,
        sameSite: 'lax',
        secure: NODE_ENV === 'production',
    });
};

export const register = async (req: Request, res: Response): Promise<void> => {
    try {
        const missingFields = validateRequiredFields(req.body || {}, ['name', 'email', 'password']);
        if (missingFields) {
            badRequest(res, missingFields);
            return;
        }

        const { name, email, password } = req.body;
        const nameError = validateMaxLength(name, 'name', 100);
        if (nameError) {
            badRequest(res, nameError);
            return;
        }

        const emailError = validateEmail(email);
        if (emailError) {
            badRequest(res, emailError);
            return;
        }

        const emailLengthError = validateMaxLength(email, 'email', 255);
        if (emailLengthError) {
            badRequest(res, emailLengthError);
            return;
        }

        const passwordLengthError = validateMinLength(password, 'password', 8);
        if (passwordLengthError) {
            badRequest(res, passwordLengthError);
            return;
        }

        const normalizedEmail = email.trim();

        const existingUser = await db.select().from(users).where(eq(users.email, normalizedEmail));
        if (existingUser.length) {
            conflict(res, 'User with such email already exists');
            return;
        }

        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        const newUser = await db
            .insert(users)
            .values({
                name,
                email: normalizedEmail,
                passwordHash,
            })
            .returning({
                id: users.id,
                name: users.name,
                email: users.email,
                avatarColor: users.avatarColor,
            });

        const token = jwt.sign({ userId: newUser[0].id }, JWT_SECRET, {
            expiresIn: JWT_EXPIRES_IN,
        });

        setAuthCookie(res, token);

        ok(res, {
            message: 'Registration successful',
            user: newUser[0],
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const login = async (req: Request, res: Response): Promise<void> => {
    try {
        const missingFields = validateRequiredFields(req.body || {}, ['email', 'password']);
        if (missingFields) {
            badRequest(res, missingFields);
            return;
        }

        const { email, password } = req.body;
        const emailError = validateEmail(email);
        if (emailError) {
            badRequest(res, emailError);
            return;
        }

        const emailLengthError = validateMaxLength(email, 'email', 255);
        if (emailLengthError) {
            badRequest(res, emailLengthError);
            return;
        }

        const passwordLengthError = validateMinLength(password, 'password', 8);
        if (passwordLengthError) {
            badRequest(res, passwordLengthError);
            return;
        }

        const normalizedEmail = email.trim();

        const userResult = await db.select().from(users).where(eq(users.email, normalizedEmail));
        const user = userResult[0];

        if (!user) {
            unauthorized(res, 'Incorrect email or password');
            return;
        }

        const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
        if (!isPasswordValid) {
            unauthorized(res, 'Incorrect email or password');
            return;
        }

        const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

        setAuthCookie(res, token);

        ok(res, {
            message: 'Login successful',
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                avatarColor: user.avatarColor,
            },
        });
    } catch (error) {
        internalServerError(res, error);
    }
};

export const logout = (req: Request, res: Response) => {
    clearAuthCookie(res);
    return noContent(res);
};
