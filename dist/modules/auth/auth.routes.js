"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const bcrypt_1 = __importDefault(require("bcrypt"));
const db_1 = require("../../db");
const validate_1 = require("../../middlewares/validate");
const jwt_1 = require("../../utils/jwt");
const AppError_1 = require("../../utils/AppError");
exports.authRouter = (0, express_1.Router)();
const loginSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email(),
        password: zod_1.z.string().min(6),
    }),
});
const registerSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email(),
        password: zod_1.z.string().min(6),
        name: zod_1.z.string().min(2),
    }),
});
exports.authRouter.post('/register', (0, validate_1.validate)(registerSchema), async (req, res, next) => {
    try {
        const { email, password, name } = req.body;
        const existingUser = await db_1.prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            throw new AppError_1.AppError('Email already in use', 400);
        }
        // Bootstrap rule: first account becomes ADMIN so the system is manageable from a fresh DB.
        const usersCount = await db_1.prisma.user.count();
        const assignedRole = usersCount === 0 ? 'ADMIN' : 'VIEWER';
        const hashedPassword = await bcrypt_1.default.hash(password, 10);
        const user = await db_1.prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                name,
                role: assignedRole,
            },
        });
        const token = (0, jwt_1.generateToken)({ userId: user.id, role: user.role });
        res.status(201).json({
            status: 'success',
            data: {
                token,
                user: { id: user.id, email: user.email, name: user.name, role: user.role },
                isBootstrapAdmin: user.role === 'ADMIN',
            }
        });
    }
    catch (error) {
        next(error);
    }
});
exports.authRouter.post('/login', (0, validate_1.validate)(loginSchema), async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const user = await db_1.prisma.user.findUnique({ where: { email } });
        if (!user) {
            throw new AppError_1.AppError('Invalid credentials', 401);
        }
        if (user.status === 'INACTIVE') {
            throw new AppError_1.AppError('Account is inactive', 403);
        }
        const isMatch = await bcrypt_1.default.compare(password, user.password);
        if (!isMatch) {
            throw new AppError_1.AppError('Invalid credentials', 401);
        }
        const token = (0, jwt_1.generateToken)({ userId: user.id, role: user.role });
        res.status(200).json({
            status: 'success',
            data: {
                token,
                user: { id: user.id, email: user.email, name: user.name, role: user.role }
            }
        });
    }
    catch (error) {
        next(error);
    }
});
