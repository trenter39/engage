import { Router } from 'express';
import {
    createTask,
    getProjectTasks,
    updateTask,
    deleteTask
} from '../controllers/task.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);

router.post('/', createTask);
router.get('/project/:projectId', getProjectTasks);
router.put('/:id', updateTask);
router.delete('/:id', deleteTask);

export default router;