"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recordsRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const db_1 = require("../../db");
const validate_1 = require("../../middlewares/validate");
const authMiddleware_1 = require("../../middlewares/authMiddleware");
const AppError_1 = require("../../utils/AppError");
const client_1 = require("@prisma/client");
exports.recordsRouter = (0, express_1.Router)();
// Apply authentication to all record routes
exports.recordsRouter.use(authMiddleware_1.authenticate);
const recordSchema = zod_1.z.object({
    body: zod_1.z.object({
        amount: zod_1.z.number().positive(),
        type: zod_1.z.nativeEnum(client_1.RecordType),
        category: zod_1.z.string().min(1),
        date: zod_1.z.string().datetime(),
        notes: zod_1.z.string().optional(),
    }),
});
const querySchema = zod_1.z.object({
    query: zod_1.z.object({
        type: zod_1.z.nativeEnum(client_1.RecordType).optional(),
        category: zod_1.z.string().optional(),
        startDate: zod_1.z.string().datetime().optional(),
        endDate: zod_1.z.string().datetime().optional(),
        page: zod_1.z.coerce.number().int().positive().optional(),
        limit: zod_1.z.coerce.number().int().positive().max(100).optional(),
    }).refine(({ startDate, endDate }) => {
        if (!startDate || !endDate)
            return true;
        return new Date(startDate) <= new Date(endDate);
    }, {
        message: 'startDate must be before or equal to endDate',
        path: ['endDate'],
    }),
});
const idParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().uuid(),
    }),
});
// CREATE - ADMIN only
exports.recordsRouter.post('/', (0, authMiddleware_1.authorize)(['ADMIN']), (0, validate_1.validate)(recordSchema), async (req, res, next) => {
    try {
        const { amount, type, category, date, notes } = req.body;
        const record = await db_1.prisma.financialRecord.create({
            data: {
                amount,
                type,
                category,
                date: new Date(date),
                notes,
                userId: req.user.userId,
            },
        });
        res.status(201).json({ status: 'success', data: record });
    }
    catch (error) {
        next(error);
    }
});
// READ (List) - ADMIN, ANALYST
exports.recordsRouter.get('/', (0, authMiddleware_1.authorize)(['ADMIN', 'ANALYST']), (0, validate_1.validate)(querySchema), async (req, res, next) => {
    try {
        const { type, category, startDate, endDate, page = 1, limit = 10 } = req.query;
        const where = {};
        if (type)
            where.type = type;
        if (category)
            where.category = category;
        if (startDate || endDate) {
            where.date = {};
            if (startDate)
                where.date.gte = new Date(startDate);
            if (endDate)
                where.date.lte = new Date(endDate);
        }
        const skip = (page - 1) * limit;
        const [records, total] = await Promise.all([
            db_1.prisma.financialRecord.findMany({
                where,
                skip,
                take: limit,
                orderBy: { date: 'desc' },
            }),
            db_1.prisma.financialRecord.count({ where }),
        ]);
        res.status(200).json({
            status: 'success',
            data: records,
            meta: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        });
    }
    catch (error) {
        next(error);
    }
});
// READ (Single) - ADMIN, ANALYST
exports.recordsRouter.get('/:id', (0, authMiddleware_1.authorize)(['ADMIN', 'ANALYST']), (0, validate_1.validate)(idParamSchema), async (req, res, next) => {
    try {
        const id = req.params.id;
        const record = await db_1.prisma.financialRecord.findUnique({ where: { id } });
        if (!record)
            throw new AppError_1.AppError('Record not found', 404);
        res.status(200).json({ status: 'success', data: record });
    }
    catch (error) {
        next(error);
    }
});
// UPDATE - ADMIN only
exports.recordsRouter.put('/:id', (0, authMiddleware_1.authorize)(['ADMIN']), (0, validate_1.validate)(idParamSchema), (0, validate_1.validate)(recordSchema), async (req, res, next) => {
    try {
        const id = req.params.id;
        const { amount, type, category, date, notes } = req.body;
        // First ensure the record exists
        const existing = await db_1.prisma.financialRecord.findUnique({ where: { id } });
        if (!existing)
            throw new AppError_1.AppError('Record not found', 404);
        const record = await db_1.prisma.financialRecord.update({
            where: { id },
            data: { amount, type, category, date: new Date(date), notes },
        });
        res.status(200).json({ status: 'success', data: record });
    }
    catch (error) {
        next(error);
    }
});
// DELETE - ADMIN only
exports.recordsRouter.delete('/:id', (0, authMiddleware_1.authorize)(['ADMIN']), (0, validate_1.validate)(idParamSchema), async (req, res, next) => {
    try {
        const id = req.params.id;
        const existing = await db_1.prisma.financialRecord.findUnique({ where: { id } });
        if (!existing)
            throw new AppError_1.AppError('Record not found', 404);
        await db_1.prisma.financialRecord.delete({ where: { id } });
        res.status(204).send();
    }
    catch (error) {
        next(error);
    }
});
