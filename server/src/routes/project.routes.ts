import { Router } from 'express';
import {
    createProject,
    getProject,
    updateProject,
    deleteProject,
    getWorkspaceProjects,
    getWorkspaceProjectsStats
} from '../controllers/project.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);

router.post('/', createProject);
router.get('/:id', getProject);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);

router.get('/workspace/:workspaceId', (req, res) => req.query.include ? getWorkspaceProjectsStats(req, res) : getWorkspaceProjects(req, res));

export default router;