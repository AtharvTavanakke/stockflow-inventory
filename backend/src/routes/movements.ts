import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const movementsRouter = Router();

movementsRouter.use(requireAuth);

movementsRouter.get(
  '/',
  requireRole('ADMIN', 'STOREKEEPER', 'PURCHASE_STAFF'),
  async (req, res, next) => {
    try {
      const productId = (req.query.productId as string)?.trim() || '';
      const type = (req.query.type as string)?.trim() || '';
      const startDate = (req.query.startDate as string)?.trim() || '';
      const endDate = (req.query.endDate as string)?.trim() || '';

      const where: Record<string, unknown> = {};
      if (productId) where.productId = productId;
      if (type) where.type = type;
      if (startDate || endDate) {
        where.createdAt = {
          ...(startDate ? { gte: new Date(startDate) } : {}),
          ...(endDate ? { lte: new Date(`${endDate}T23:59:59.999Z`) } : {}),
        };
      }

      const movements = await prisma.stockMovement.findMany({
        where,
        include: {
          product: { include: { unit: true, category: true } },
          user: { select: { id: true, name: true, role: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 250,
      });

      res.json({ movements });
    } catch (err) {
      next(err);
    }
  }
);

// Reconciliation check: verifies Product.currentStock === SUM(StockMovement.quantity)
movementsRouter.get(
  '/reconcile',
  requireRole('ADMIN', 'STOREKEEPER', 'PURCHASE_STAFF'),
  async (_req, res, next) => {
    try {
      const products = await prisma.product.findMany({
        include: {
          movements: { select: { quantity: true } },
        },
        orderBy: { sku: 'asc' },
      });

      const items = products.map((p) => {
        const ledgerBalance = p.movements.reduce((sum, m) => sum + m.quantity, 0);
        const discrepancy = p.currentStock - ledgerBalance;
        return {
          productId: p.id,
          sku: p.sku,
          name: p.name,
          currentStock: p.currentStock,
          ledgerBalance,
          discrepancy,
          reconciled: discrepancy === 0,
        };
      });

      const allReconciled = items.every((i) => i.reconciled);
      res.json({ allReconciled, items });
    } catch (err) {
      next(err);
    }
  }
);
