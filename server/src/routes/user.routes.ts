import { Router } from 'express';
import {
    getCurrentUser,
    updateProfile,
    updatePassword,
    deleteAccount
} from '../controllers/user.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);

router.get('/me', getCurrentUser);
router.put('/me', updateProfile);
router.patch('/me/password', updatePassword);
router.delete('/me', deleteAccount);

export default router;