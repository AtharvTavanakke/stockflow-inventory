import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';

export const categoriesRouter = Router();

categoriesRouter.use(requireAuth);

// Categories
categoriesRouter.get('/categories', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: { name: 'asc' },
    });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

const categorySchema = z.object({
  name: z.string().min(2).max(60),
  description: z.string().max(200).optional(),
});

categoriesRouter.post(
  '/categories',
  requireRole('ADMIN', 'STOREKEEPER'),
  async (req, res, next) => {
    try {
      const data = categorySchema.parse(req.body);
      const category = await prisma.category.create({
        data: { name: data.name.trim(), description: data.description?.trim() },
      });
      res.status(201).json({ category });
    } catch (err) {
      next(err);
    }
  }
);

categoriesRouter.delete(
  '/categories/:id',
  requireRole('ADMIN'),
  async (req, res, next) => {
    try {
      const count = await prisma.product.count({ where: { categoryId: String(req.params.id) } });
      if (count > 0) {
        throw new AppError(400, 'Cannot delete category with assigned products');
      }
      await prisma.category.delete({ where: { id: String(req.params.id) } });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

// Units
categoriesRouter.get('/units', async (_req, res, next) => {
  try {
    const units = await prisma.unit.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: { name: 'asc' },
    });
    res.json({ units });
  } catch (err) {
    next(err);
  }
});

const unitSchema = z.object({
  name: z.string().min(1).max(40),
  abbreviation: z.string().min(1).max(12),
});

categoriesRouter.post(
  '/units',
  requireRole('ADMIN', 'STOREKEEPER'),
  async (req, res, next) => {
    try {
      const data = unitSchema.parse(req.body);
      const unit = await prisma.unit.create({
        data: { name: data.name.trim(), abbreviation: data.abbreviation.trim() },
      });
      res.status(201).json({ unit });
    } catch (err) {
      next(err);
    }
  }
);

categoriesRouter.delete(
  '/units/:id',
  requireRole('ADMIN'),
  async (req, res, next) => {
    try {
      const count = await prisma.product.count({ where: { unitId: String(req.params.id) } });
      if (count > 0) {
        throw new AppError(400, 'Cannot delete unit assigned to products');
      }
      await prisma.unit.delete({ where: { id: String(req.params.id) } });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);
