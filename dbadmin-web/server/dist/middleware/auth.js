import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { AppError } from './error.js';
export function authMiddleware(req, _res, next) {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new AppError('No token provided', 401, 'UNAUTHORIZED');
        }
        const token = authHeader.slice(7);
        try {
            const decoded = jwt.verify(token, config.jwt.secret);
            req.user = decoded;
            next();
        }
        catch (jwtError) {
            throw new AppError('Invalid or expired token', 401, 'INVALID_TOKEN');
        }
    }
    catch (error) {
        next(error);
    }
}
//# sourceMappingURL=auth.js.map