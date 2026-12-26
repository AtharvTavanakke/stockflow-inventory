import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { applyStockChange } from '../lib/stock.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';

export const adjustmentsRouter = Router();

adjustmentsRouter.use(requireAuth);

adjustmentsRouter.get(
  '/',
  requireRole('ADMIN', 'STOREKEEPER', 'PURCHASE_STAFF'),
  async (_req, res, next) => {
    try {
      const adjustments = await prisma.stockAdjustment.findMany({
        include: {
          product: { include: { unit: true } },
          user: { select: { id: true, name: true, role: true } },
        },
        orderBy: { createdAt: 'desc' },
      });
      res.json({ adjustments });
    } catch (err) {
      next(err);
    }
  }
);

const createAdjustmentSchema = z.object({
  productId: z.string().min(1),
  quantityChange: z.number().int().refine((n) => n !== 0, 'Quantity change cannot be zero'),
  type: z.enum(['ADJUSTMENT', 'SALE_RETURN', 'PURCHASE_RETURN']),
  reason: z.string().min(3, 'A clear reason is required').max(250),
});

adjustmentsRouter.post(
  '/',
  requireRole('ADMIN', 'STOREKEEPER'),
  async (req, res, next) => {
    try {
      const data = createAdjustmentSchema.parse(req.body);
      const userId = req.user!.userId;

      if (data.type === 'SALE_RETURN' && data.quantityChange < 0) {
        throw new AppError(400, 'Sales return must be a positive quantity');
      }
      if (data.type === 'PURCHASE_RETURN' && data.quantityChange > 0) {
        throw new AppError(400, 'Purchase return must be a negative quantity');
      }

      const movementType =
        data.type === 'ADJUSTMENT' ? 'ADJUSTMENT' : 'RETURN';

      const result = await prisma.$transaction(async (tx) => {
        const referenceNo = `ADJ-${Date.now().toString().slice(-6)}`;
        const adjustment = await tx.stockAdjustment.create({
          data: {
            productId: data.productId,
            quantityChange: data.quantityChange,
            type: data.type,
            reason: data.reason.trim(),
            referenceNo,
            userId,
          },
          include: {
            product: { include: { unit: true } },
            user: { select: { id: true, name: true } },
          },
        });

        const { movement } = await applyStockChange(tx, {
          productId: data.productId,
          quantityChange: data.quantityChange,
          type: movementType,
          reason: `${data.type}: ${data.reason.trim()}`,
          referenceType: 'ADJUSTMENT',
          referenceId: adjustment.id,
          userId,
        });

        return { adjustment, movement };
      });

      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  }
);
