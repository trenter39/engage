import {
    pgTable,
    serial,
    varchar,
    timestamp,
    integer,
    text,
    jsonb,
    uniqueIndex,
    pgEnum,
} from 'drizzle-orm/pg-core';

export const eventTypeEnum = pgEnum('event_type', [
    'task_created',
    'task_resolved',
    'task_reopened',
    'priority_changed',
    'assignee_changed',
    'title_changed',
    'description_changed',
    'status_changed',
    'due_date_changed',
    'field_updated',
    'comment_added',
]);

export type ChangePayload = {
    field: string;
    from: string | null;
    to: string | null;
};

export const users = pgTable('users', {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 100 }).notNull(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    avatarColor: varchar('avatar_color', { length: 20 }).notNull().default('rose'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const workspaces = pgTable('workspaces', {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    description: varchar('description', { length: 255 }),
    ownerId: integer('owner_id')
        .references(() => users.id)
        .notNull(),
    inviteToken: varchar('invite_token', { length: 255 }).notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const workspaceMembers = pgTable(
    'workspace_members',
    {
        id: serial('id').primaryKey(),
        workspaceId: integer('workspace_id')
            .references(() => workspaces.id)
            .notNull(),
        userId: integer('user_id')
            .references(() => users.id)
            .notNull(),
        role: varchar('role', { length: 50 }).notNull().default('member'),
        joinedAt: timestamp('joined_at', { withTimezone: true }).defaultNow().notNull(),
    },
    (table) => [
        uniqueIndex('workspace_members_workspace_user_unique').on(table.workspaceId, table.userId),
    ]
);

export const projects = pgTable(
    'projects',
    {
        id: serial('id').primaryKey(),
        name: varchar('name', { length: 255 }).notNull(),
        workspaceId: integer('workspace_id')
            .references(() => workspaces.id)
            .notNull(),
        createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
        keyPrefix: varchar('key_prefix', { length: 4 }),
    },
    (table) => [
        uniqueIndex('projects_workspace_key_prefix_unique').on(table.workspaceId, table.keyPrefix),
    ]
);

export const tasks = pgTable('tasks', {
    id: serial('id').primaryKey(),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    status: varchar('status', { length: 50 }).notNull().default('todo'),
    startedAt: timestamp('started_at', { withTimezone: true }),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    completedById: integer('completed_by_id').references(() => users.id),
    createdById: integer('created_by_id').references(() => users.id),
    priority: varchar('priority', { length: 50 }),
    projectId: integer('project_id')
        .references(() => projects.id)
        .notNull(),
    workspaceId: integer('workspace_id')
        .references(() => workspaces.id)
        .notNull(),
    assigneeId: integer('assignee_id').references(() => users.id),
    dueDate: timestamp('due_date'),
    taskNumber: integer('task_number'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const taskEvents = pgTable('task_events', {
    id: serial('id').primaryKey(),
    taskId: integer('task_id')
        .references(() => tasks.id, { onDelete: 'cascade' })
        .notNull(),
    actorId: integer('actor_id')
        .references(() => users.id, { onDelete: 'cascade' })
        .notNull(),
    commentId: integer('comment_id').references(() => comments.id, { onDelete: 'cascade' }),
    eventType: varchar('event_type', { length: 50 }).notNull(),
    changes: jsonb('changes').$type<ChangePayload[]>(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const comments = pgTable('comments', {
    id: serial('id').primaryKey(),
    taskId: integer('task_id')
        .references(() => tasks.id, { onDelete: 'cascade' })
        .notNull(),
    userId: integer('user_id')
        .references(() => users.id, { onDelete: 'cascade' })
        .notNull(),
    message: text('message').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
