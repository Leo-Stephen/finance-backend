"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorize = exports.authenticate = void 0;
const jwt_1 = require("../utils/jwt");
const AppError_1 = require("../utils/AppError");
const db_1 = require("../db");
const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new AppError_1.AppError('Not authenticated', 401);
        }
        const token = authHeader.split(' ')[1];
        const decoded = (0, jwt_1.verifyToken)(token);
        // Verify user still exists and is active
        const user = await db_1.prisma.user.findUnique({ where: { id: decoded.userId } });
        if (!user) {
            throw new AppError_1.AppError('User not found', 401);
        }
        if (user.status === 'INACTIVE') {
            throw new AppError_1.AppError('User account is inactive', 403);
        }
        req.user = { userId: user.id, role: user.role };
        next();
    }
    catch (error) {
        if (error instanceof AppError_1.AppError) {
            return next(error);
        }
        if (error.name === 'TokenExpiredError') {
            return next(new AppError_1.AppError('Token expired', 401));
        }
        return next(new AppError_1.AppError('Unauthorized', 401));
    }
};
exports.authenticate = authenticate;
const authorize = (roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new AppError_1.AppError('Not authenticated', 401));
        }
        if (!roles.includes(req.user.role)) {
            return next(new AppError_1.AppError('Forbidden: Insufficient privileges', 403));
        }
        next();
    };
};
exports.authorize = authorize;
