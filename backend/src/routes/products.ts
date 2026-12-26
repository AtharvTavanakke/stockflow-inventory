import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';

export const productsRouter = Router();

productsRouter.use(requireAuth);

productsRouter.get('/', async (req, res, next) => {
  try {
    const search = (req.query.search as string)?.trim() || '';
    const categoryId = (req.query.categoryId as string)?.trim() || '';
    const status = (req.query.status as string)?.trim() || '';

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { sku: { contains: search } },
        { barcode: { contains: search } },
      ];
    }
    if (categoryId) {
      where.categoryId = categoryId;
    }

    const products = await prisma.product.findMany({
      where,
      include: { category: true, unit: true },
      orderBy: { name: 'asc' },
    });

    const filtered = products.filter((p) => {
      if (status === 'LOW') return p.active && p.currentStock > 0 && p.currentStock <= p.reorderLevel;
      if (status === 'OUT') return p.active && p.currentStock === 0;
      if (status === 'OK') return p.active && p.currentStock > p.reorderLevel;
      if (status === 'INACTIVE') return !p.active;
      return true;
    });

    res.json({ products: filtered });
  } catch (err) {
    next(err);
  }
});

productsRouter.get('/:id/analytics', async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: String(req.params.id) },
      include: { category: true, unit: true },
    });
    if (!product) throw new AppError(404, 'Product not found');

    const movements = await prisma.stockMovement.findMany({
      where: { productId: product.id },
      include: { user: { select: { name: true, role: true } } },
      orderBy: { createdAt: 'asc' },
    });

    const stockTrend = movements.map((m) => ({
      date: m.createdAt.toISOString().slice(0, 10),
      label: new Date(m.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      balance: m.balanceAfter,
      change: m.quantity,
      type: m.type,
    }));

    const totalSold = movements
      .filter((m) => m.type === 'SALE')
      .reduce((sum, m) => sum + Math.abs(m.quantity), 0);
    const totalPurchased = movements
      .filter((m) => m.type === 'PURCHASE')
      .reduce((sum, m) => sum + m.quantity, 0);

    res.json({
      product,
      stats: {
        totalSold,
        totalPurchased,
        stockValue: Number((product.currentStock * product.unitPrice).toFixed(2)),
        movementCount: movements.length,
      },
      stockTrend,
      movements: [...movements].reverse(),
    });
  } catch (err) {
    next(err);
  }
});

const createProductSchema = z.object({
  sku: z.string().min(2).max(40),
  barcode: z.string().max(60).optional().nullable(),
  name: z.string().min(2).max(120),
  categoryId: z.string().min(1),
  unitId: z.string().min(1),
  unitPrice: z.number().nonnegative(),
  costPrice: z.number().nonnegative().default(0),
  reorderLevel: z.number().int().nonnegative().default(10),
  openingStock: z.number().int().nonnegative().default(0),
  active: z.boolean().default(true),
});

productsRouter.post(
  '/',
  requireRole('ADMIN', 'STOREKEEPER'),
  async (req, res, next) => {
    try {
      const data = createProductSchema.parse(req.body);
      const userId = req.user!.userId;

      const product = await prisma.$transaction(async (tx) => {
        const created = await tx.product.create({
          data: {
            sku: data.sku.trim().toUpperCase(),
            barcode: data.barcode?.trim() || null,
            name: data.name.trim(),
            categoryId: data.categoryId,
            unitId: data.unitId,
            unitPrice: data.unitPrice,
            costPrice: data.costPrice,
            reorderLevel: data.reorderLevel,
            openingStock: data.openingStock,
            currentStock: data.openingStock,
            active: data.active,
          },
          include: { category: true, unit: true },
        });

        if (data.openingStock > 0) {
          await tx.stockMovement.create({
            data: {
              productId: created.id,
              type: 'OPENING',
              quantity: data.openingStock,
              balanceAfter: data.openingStock,
              reason: 'Opening stock on product creation',
              referenceType: 'PRODUCT',
              referenceId: created.id,
              userId,
            },
          });
        }

        return created;
      });

      res.status(201).json({ product });
    } catch (err) {
      next(err);
    }
  }
);

const updateProductSchema = z.object({
  sku: z.string().min(2).max(40),
  barcode: z.string().max(60).optional().nullable(),
  name: z.string().min(2).max(120),
  categoryId: z.string().min(1),
  unitId: z.string().min(1),
  unitPrice: z.number().nonnegative(),
  costPrice: z.number().nonnegative().default(0),
  reorderLevel: z.number().int().nonnegative(),
  active: z.boolean().optional(),
});

productsRouter.put(
  '/:id',
  requireRole('ADMIN', 'STOREKEEPER'),
  async (req, res, next) => {
    try {
      const data = updateProductSchema.parse(req.body);
      const product = await prisma.product.update({
        where: { id: String(req.params.id) },
        data: {
          sku: data.sku.trim().toUpperCase(),
          barcode: data.barcode?.trim() || null,
          name: data.name.trim(),
          categoryId: data.categoryId,
          unitId: data.unitId,
          unitPrice: data.unitPrice,
          costPrice: data.costPrice,
          reorderLevel: data.reorderLevel,
          ...(data.active !== undefined ? { active: data.active } : {}),
        },
        include: { category: true, unit: true },
      });
      res.json({ product });
    } catch (err) {
      next(err);
    }
  }
);

productsRouter.patch(
  '/:id/toggle',
  requireRole('ADMIN', 'STOREKEEPER'),
  async (req, res, next) => {
    try {
      const existing = await prisma.product.findUnique({ where: { id: String(req.params.id) } });
      if (!existing) throw new AppError(404, 'Product not found');
      const product = await prisma.product.update({
        where: { id: existing.id },
        data: { active: !existing.active },
        include: { category: true, unit: true },
      });
      res.json({ product });
    } catch (err) {
      next(err);
    }
  }
);
