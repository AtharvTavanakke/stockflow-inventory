import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { hashPassword, signToken, verifyPassword } from '../lib/auth.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (!user || !user.active) {
      throw new AppError(401, 'Invalid email or password');
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'Invalid email or password');
    }

    const role = user.role as 'ADMIN' | 'STOREKEEPER' | 'PURCHASE_STAFF' | 'CASHIER';
    const token = signToken({
      userId: user.id,
      email: user.email,
      role,
      name: user.name,
    });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: { id: true, name: true, email: true, role: true, active: true, createdAt: true },
    });
    if (!user) {
      throw new AppError(404, 'User not found');
    }
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// Admin-only user management
authRouter.get('/users', requireAuth, requireRole('ADMIN'), async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, active: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

const createUserSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['ADMIN', 'STOREKEEPER', 'PURCHASE_STAFF', 'CASHIER']),
});

authRouter.post('/users', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const data = createUserSchema.parse(req.body);
    const passwordHash = await hashPassword(data.password);
    const user = await prisma.user.create({
      data: {
        name: data.name.trim(),
        email: data.email.toLowerCase().trim(),
        passwordHash,
        role: data.role,
      },
      select: { id: true, name: true, email: true, role: true, active: true, createdAt: true },
    });
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
});

authRouter.patch('/users/:id/toggle', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const target = await prisma.user.findUnique({ where: { id: String(req.params.id) } });
    if (!target) throw new AppError(404, 'User not found');
    if (target.id === req.user!.userId) {
      throw new AppError(400, 'Cannot deactivate your own account');
    }
    const updated = await prisma.user.update({
      where: { id: target.id },
      data: { active: !target.active },
      select: { id: true, name: true, email: true, role: true, active: true },
    });
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

// Shop settings
authRouter.get('/settings', requireAuth, async (_req, res, next) => {
  try {
    let settings = await prisma.shopSettings.findUnique({ where: { id: 'default' } });
    if (!settings) {
      settings = await prisma.shopSettings.create({ data: { id: 'default' } });
    }
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

const settingsSchema = z.object({
  shopName: z.string().min(2).max(100),
  currency: z.string().min(1).max(10),
  lowStockNote: z.string().max(250).optional(),
});

authRouter.put('/settings', requireAuth, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const data = settingsSchema.parse(req.body);
    const settings = await prisma.shopSettings.upsert({
      where: { id: 'default' },
      update: data,
      create: { id: 'default', ...data },
    });
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});
