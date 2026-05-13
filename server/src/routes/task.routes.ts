import { Router } from 'express';
import {
    createTask,
    getTask,
    getTaskEvents,
    updateTask,
    deleteTask
} from '../controllers/task.controller';
import {
    getTaskComments,
    createComment
} from '../controllers/comments.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);

router.post('/', createTask);
router.get('/:id/events', getTaskEvents);
router.get('/:id/comments', getTaskComments);
router.post('/:id/comments', createComment);
router.get('/:id', getTask);
router.patch('/:id', updateTask);
router.delete('/:id', deleteTask);

export default router;