import { Router } from 'express';
import {
    createWorkspace,
    getUserWorkspaces,
    getWorkspace,
    getWorkspaceUsers,
    updateWorkspace,
    deleteWorkspace,
    joinWorkspace,
    leaveWorkspace
} from '../controllers/workspace.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);

router.post('/', createWorkspace);
router.get('/', getUserWorkspaces);
router.get('/:id/users', getWorkspaceUsers);
router.get('/:id', getWorkspace);
router.put('/:id', updateWorkspace);
router.delete('/:id', deleteWorkspace);

router.post('/join/:token', joinWorkspace);
router.post('/:id/leave', leaveWorkspace);


export default router;