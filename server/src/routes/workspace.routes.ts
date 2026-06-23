import { Router } from 'express';
import {
    createWorkspace,
    getUserWorkspaces,
    getWorkspace,
    updateWorkspace,
    deleteWorkspace,
    getWorkspaceInvitePreview,
    joinWorkspace,
    leaveWorkspace,
    getWorkspaceMembers,
    updateWorkspaceMemberRole,
    removeWorkspaceMember,
    transferWorkspaceOwnership,
    getWorkspaceProjects,
    getWorkspaceProjectsStats,
    getWorkspaceMetrics,
    getWorkspaceTasks,
} from '../controllers/workspace.controller';
import { getWorkspaceMemberTasks } from '../controllers/user.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.get('/invite/:token', getWorkspaceInvitePreview);

router.use(authenticateToken);

router.post('/', createWorkspace);
router.get('/', getUserWorkspaces);
router.get('/:id/members', getWorkspaceMembers);
router.get('/:id/members/:userId/tasks', getWorkspaceMemberTasks);
router.get('/:id/tasks', getWorkspaceTasks);
router.get('/:id/metrics', getWorkspaceMetrics);
router.patch('/:id/members/:memberUserId/role', updateWorkspaceMemberRole);
router.delete('/:id/members/:memberUserId', removeWorkspaceMember);
router.post('/:id/transfer-ownership', transferWorkspaceOwnership);
router.get('/:id/projects', (req, res) =>
    req.query.include ? getWorkspaceProjectsStats(req, res) : getWorkspaceProjects(req, res)
);
router.get('/:id', getWorkspace);
router.put('/:id', updateWorkspace);
router.delete('/:id', deleteWorkspace);

router.post('/join/:token', joinWorkspace);
router.post('/:id/leave', leaveWorkspace);

export default router;
