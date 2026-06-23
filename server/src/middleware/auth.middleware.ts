import { Request, Response, NextFunction } from 'express';
import jwt, { VerifyErrors } from 'jsonwebtoken';
import { JWT_SECRET } from '../config/conf.js';

export interface AuthRequest extends Request {
    user?: {
        id: number;
    };
}

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction): void => {
    let token = req.cookies?.token;

    if (!token) {
        res.status(401).json({ message: 'Unauthorized' });
        return;
    }

    jwt.verify(token, JWT_SECRET, (error: VerifyErrors | null, decoded: any) => {
        if (error) {
            res.status(403).json({ message: 'Invalid or expired token' });
            return;
        }

        req.user = { id: decoded.userId };
        next();
    });
};
