import express, { Express, NextFunction, Request, Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth.routes';
import workspaceRoutes from './routes/workspace.routes';
import projectRoutes from './routes/project.routes';
import taskRoutes from './routes/task.routes';
import userRoutes from './routes/user.routes';
import commentsRoutes from './routes/comments.routes';
import { PORT, CLIENT_URL } from './config/conf';

const app: Express = express();

app.use((req, res, next) => {
    const contentType = req.get('content-type');
    if (
        contentType !== undefined &&
        !/^[^\s/;]+\/[^\s/;]+(?:\s*;.*)?$/.test(contentType)
    ) {
        res.status(400).json({ error: 'Invalid Content-Type' });
        return;
    }

    next();
});
app.use(express.json());
app.use(cookieParser());
app.use(
    cors({
        origin: CLIENT_URL,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
        credentials: true,
    })
);
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/comments', commentsRoutes);
app.use('/api/users', userRoutes);
app.use('/api/workspaces', workspaceRoutes);

app.use(
    (error: unknown, _req: Request, res: Response, next: NextFunction): void => {
        if (res.headersSent) {
            next(error);
            return;
        }

        const status =
            typeof error === 'object' &&
            error !== null &&
            'status' in error &&
            typeof error.status === 'number'
                ? error.status
                : null;

        if (status === 400 || status === 413 || status === 415) {
            res.status(status).json({ error: 'Invalid request body' });
            return;
        }

        next(error);
    }
);

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
