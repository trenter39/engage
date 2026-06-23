import { Router } from 'express';
import {
    createProject,
    getProject,
    getProjectTasks,
    getProjectActivity,
    updateProject,
    deleteProject,
} from '../controllers/project.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);

router.post('/', createProject);
router.get('/:id/tasks', getProjectTasks);
router.get('/:id/activity', getProjectActivity);
router.get('/:id', getProject);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);

export default router;
