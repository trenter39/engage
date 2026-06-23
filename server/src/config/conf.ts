import dotenv from 'dotenv';
import type { SignOptions } from 'jsonwebtoken';
dotenv.config();

function getEnv(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
}

export const PORT = Number(getEnv('PORT'));
export const CLIENT_URL = getEnv('CLIENT_URL');
export const DATABASE_URL = getEnv('DATABASE_URL');
export const JWT_SECRET = getEnv('JWT_SECRET');
export const JWT_EXPIRES_IN = getEnv('JWT_EXPIRES_IN') as SignOptions['expiresIn'];
export const NODE_ENV = process.env.NODE_ENV ?? 'development';
