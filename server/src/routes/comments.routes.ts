import { Router } from 'express';
import {
    updateComment,
    deleteComment
} from '../controllers/comments.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);

router.patch('/:commentId', updateComment);
router.delete('/:commentId', deleteComment);

export default router;
