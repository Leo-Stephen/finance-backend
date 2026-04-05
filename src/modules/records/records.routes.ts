import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../../db';
import { validate } from '../../middlewares/validate';
import { authenticate, authorize } from '../../middlewares/authMiddleware';
import { AppError } from '../../utils/AppError';
import { RecordType, Prisma } from '@prisma/client';

export const recordsRouter = Router();

// Apply authentication to all record routes
recordsRouter.use(authenticate);

const recordSchema = z.object({
  body: z.object({
    amount: z.number().positive(),
    type: z.nativeEnum(RecordType),
    category: z.string().min(1),
    date: z.string().datetime(),
    notes: z.string().optional(),
  }),
});

const querySchema = z.object({
  query: z.object({
    type: z.nativeEnum(RecordType).optional(),
    category: z.string().optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
  }).refine(
    ({ startDate, endDate }) => {
      if (!startDate || !endDate) return true;
      return new Date(startDate) <= new Date(endDate);
    },
    {
      message: 'startDate must be before or equal to endDate',
      path: ['endDate'],
    }
  ),
});

const idParamSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

type RecordsQuery = {
  type?: RecordType;
  category?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
};

// CREATE - ADMIN only
recordsRouter.post('/', authorize(['ADMIN']), validate(recordSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { amount, type, category, date, notes } = req.body;
    
    const record = await prisma.financialRecord.create({
      data: {
        amount,
        type,
        category,
        date: new Date(date),
        notes,
        userId: req.user!.userId,
      },
    });

    res.status(201).json({ status: 'success', data: record });
  } catch (error) {
    next(error);
  }
});

// READ (List) - ADMIN, ANALYST
recordsRouter.get('/', authorize(['ADMIN', 'ANALYST']), validate(querySchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { type, category, startDate, endDate, page = 1, limit = 10 } = req.query as unknown as RecordsQuery;

    const where: Prisma.FinancialRecordWhereInput = {};
    if (type) where.type = type;
    if (category) where.category = category;
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;

    const [records, total] = await Promise.all([
      prisma.financialRecord.findMany({
        where,
        skip,
        take: limit,
        orderBy: { date: 'desc' },
      }),
      prisma.financialRecord.count({ where }),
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
  } catch (error) {
    next(error);
  }
});

// READ (Single) - ADMIN, ANALYST
recordsRouter.get('/:id', authorize(['ADMIN', 'ANALYST']), validate(idParamSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const record = await prisma.financialRecord.findUnique({ where: { id } });
    if (!record) throw new AppError('Record not found', 404);

    res.status(200).json({ status: 'success', data: record });
  } catch (error) {
    next(error);
  }
});

// UPDATE - ADMIN only
recordsRouter.put('/:id', authorize(['ADMIN']), validate(idParamSchema), validate(recordSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const { amount, type, category, date, notes } = req.body;
    
    // First ensure the record exists
    const existing = await prisma.financialRecord.findUnique({ where: { id } });
    if (!existing) throw new AppError('Record not found', 404);

    const record = await prisma.financialRecord.update({
      where: { id },
      data: { amount, type, category, date: new Date(date), notes },
    });

    res.status(200).json({ status: 'success', data: record });
  } catch (error) {
    next(error);
  }
});

// DELETE - ADMIN only
recordsRouter.delete('/:id', authorize(['ADMIN']), validate(idParamSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.financialRecord.findUnique({ where: { id } });
    if (!existing) throw new AppError('Record not found', 404);

    await prisma.financialRecord.delete({ where: { id } });

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});
