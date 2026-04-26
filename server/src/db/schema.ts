import {
    pgTable,
    serial,
    varchar,
    timestamp,
    integer,
    text
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 100 }).notNull(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    role: varchar('role', {length: 100})
});

export const workspaces = pgTable('workspaces', {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    description: varchar('description', { length: 255 }),
    ownerId: integer('owner_id').references(() => users.id).notNull(),
    inviteToken: varchar('invite_token', { length: 255 }).notNull().unique(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const workspaceMembers = pgTable('workspace_members', {
    id: serial('id').primaryKey(),
    workspaceId: integer('workspace_id').references(() => workspaces.id).notNull(),
    userId: integer('user_id').references(() => users.id).notNull(),
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
});

export const projects = pgTable('projects', {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    workspaceId: integer('workspace_id').references(() => workspaces.id).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const tasks = pgTable('tasks', {
    id: serial('id').primaryKey(),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    status: varchar('status', { length: 50 }).notNull().default('todo'),
    priority: varchar('priority', { length: 50 }).notNull().default('medium'),
    projectId: integer('project_id').references(() => projects.id).notNull(),
    assigneeId: integer('assignee_id').references(() => users.id),
    dueDate: timestamp('due_date'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
});