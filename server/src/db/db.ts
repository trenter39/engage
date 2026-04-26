import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema.js';
import {
    DATABASE_URL
} from '../config/conf.js';

const connectionString = DATABASE_URL;

if (!connectionString) {
    throw new Error('DATABASE_URL is not defined in .env');
}

const client = postgres(connectionString);

export const db = drizzle(client, { schema });