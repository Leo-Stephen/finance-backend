"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.usersRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const db_1 = require("../../db");
const validate_1 = require("../../middlewares/validate");
const authMiddleware_1 = require("../../middlewares/authMiddleware");
const AppError_1 = require("../../utils/AppError");
const client_1 = require("@prisma/client");
exports.usersRouter = (0, express_1.Router)();
// Only ADMIN can access user management
exports.usersRouter.use(authMiddleware_1.authenticate, (0, authMiddleware_1.authorize)(['ADMIN']));
exports.usersRouter.get('/', async (req, res, next) => {
    try {
        const users = await db_1.prisma.user.findMany({
            select: { id: true, email: true, name: true, role: true, status: true, createdAt: true },
        });
        res.status(200).json({ status: 'success', data: users });
    }
    catch (error) {
        next(error);
    }
});
const updateRoleSchema = zod_1.z.object({
    body: zod_1.z.object({
        role: zod_1.z.nativeEnum(client_1.Role),
    }),
});
const userIdParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().uuid(),
    }),
});
exports.usersRouter.patch('/:id/role', (0, validate_1.validate)(userIdParamSchema), (0, validate_1.validate)(updateRoleSchema), async (req, res, next) => {
    try {
        const id = req.params.id;
        const { role } = req.body;
        const existingUser = await db_1.prisma.user.findUnique({ where: { id } });
        if (!existingUser) {
            throw new AppError_1.AppError('User not found', 404);
        }
        const user = await db_1.prisma.user.update({
            where: { id },
            data: { role },
            select: { id: true, email: true, role: true },
        });
        res.status(200).json({ status: 'success', data: user });
    }
    catch (error) {
        next(error);
    }
});
const updateStatusSchema = zod_1.z.object({
    body: zod_1.z.object({
        status: zod_1.z.nativeEnum(client_1.UserStatus),
    }),
});
exports.usersRouter.patch('/:id/status', (0, validate_1.validate)(userIdParamSchema), (0, validate_1.validate)(updateStatusSchema), async (req, res, next) => {
    try {
        const id = req.params.id;
        const { status } = req.body;
        const existingUser = await db_1.prisma.user.findUnique({ where: { id } });
        if (!existingUser) {
            throw new AppError_1.AppError('User not found', 404);
        }
        const user = await db_1.prisma.user.update({
            where: { id },
            data: { status },
            select: { id: true, email: true, status: true },
        });
        res.status(200).json({ status: 'success', data: user });
    }
    catch (error) {
        next(error);
    }
});
