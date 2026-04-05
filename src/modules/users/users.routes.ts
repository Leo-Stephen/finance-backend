import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../../db';
import { validate } from '../../middlewares/validate';
import { authenticate, authorize } from '../../middlewares/authMiddleware';
import { AppError } from '../../utils/AppError';
import { Role, UserStatus } from '@prisma/client';

export const usersRouter = Router();

// Only ADMIN can access user management
usersRouter.use(authenticate, authorize(['ADMIN']));

usersRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, email: true, name: true, role: true, status: true, createdAt: true },
    });
    res.status(200).json({ status: 'success', data: users });
  } catch (error) {
    next(error);
  }
});

const updateRoleSchema = z.object({
  body: z.object({
    role: z.nativeEnum(Role),
  }),
});

const userIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

usersRouter.patch('/:id/role', validate(userIdParamSchema), validate(updateRoleSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const { role } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { id } });
    if (!existingUser) {
      throw new AppError('User not found', 404);
    }

    const user = await prisma.user.update({
      where: { id },
      data: { role },
      select: { id: true, email: true, role: true },
    });

    res.status(200).json({ status: 'success', data: user });
  } catch (error) {
    next(error);
  }
});

const updateStatusSchema = z.object({
  body: z.object({
    status: z.nativeEnum(UserStatus),
  }),
});

usersRouter.patch('/:id/status', validate(userIdParamSchema), validate(updateStatusSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const { status } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { id } });
    if (!existingUser) {
      throw new AppError('User not found', 404);
    }

    const user = await prisma.user.update({
      where: { id },
      data: { status },
      select: { id: true, email: true, status: true },
    });

    res.status(200).json({ status: 'success', data: user });
  } catch (error) {
    next(error);
  }
});
