import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { applyStockChange } from '../lib/stock.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';

export const purchasesRouter = Router();

purchasesRouter.use(requireAuth);

purchasesRouter.get('/', async (_req, res, next) => {
  try {
    const purchases = await prisma.purchase.findMany({
      include: {
        supplier: true,
        user: { select: { id: true, name: true, role: true } },
        items: { include: { product: { include: { unit: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ purchases });
  } catch (err) {
    next(err);
  }
});

const createPurchaseSchema = z.object({
  supplierId: z.string().min(1),
  notes: z.string().max(250).optional(),
  receiveNow: z.boolean().optional().default(false),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().positive(),
        unitCost: z.number().nonnegative(),
      })
    )
    .min(1),
});

purchasesRouter.post(
  '/',
  requireRole('ADMIN', 'PURCHASE_STAFF', 'STOREKEEPER'),
  async (req, res, next) => {
    try {
      const data = createPurchaseSchema.parse(req.body);
      const userId = req.user!.userId;

      const totalAmount = data.items.reduce(
        (sum, item) => sum + item.quantity * item.unitCost,
        0
      );
      const referenceNo = `PO-${Date.now().toString().slice(-6)}`;

      const purchase = await prisma.$transaction(async (tx) => {
        const created = await tx.purchase.create({
          data: {
            referenceNo,
            supplierId: data.supplierId,
            status: data.receiveNow ? 'RECEIVED' : 'PENDING',
            totalAmount,
            notes: data.notes?.trim() || null,
            userId,
            receivedAt: data.receiveNow ? new Date() : null,
            items: {
              create: data.items.map((item) => ({
                productId: item.productId,
                quantity: item.quantity,
                unitCost: item.unitCost,
                lineTotal: item.quantity * item.unitCost,
              })),
            },
          },
          include: {
            supplier: true,
            items: { include: { product: true } },
          },
        });

        if (data.receiveNow) {
          for (const item of created.items) {
            await applyStockChange(tx, {
              productId: item.productId,
              quantityChange: item.quantity,
              type: 'PURCHASE',
              reason: `Received ${created.referenceNo}`,
              referenceType: 'PURCHASE',
              referenceId: created.id,
              userId,
            });
          }
        }

        return created;
      });

      res.status(201).json({ purchase });
    } catch (err) {
      next(err);
    }
  }
);

purchasesRouter.post(
  '/:id/receive',
  requireRole('ADMIN', 'PURCHASE_STAFF', 'STOREKEEPER'),
  async (req, res, next) => {
    try {
      const userId = req.user!.userId;
      const purchase = await prisma.$transaction(async (tx) => {
        const existing = await tx.purchase.findUnique({
          where: { id: String(req.params.id) },
          include: { items: true },
        });
        if (!existing) throw new AppError(404, 'Purchase order not found');
        if (existing.status === 'RECEIVED') {
          throw new AppError(400, 'Purchase order already received');
        }
        if (existing.status === 'CANCELLED') {
          throw new AppError(400, 'Cannot receive a cancelled purchase order');
        }

        const updated = await tx.purchase.update({
          where: { id: existing.id },
          data: { status: 'RECEIVED', receivedAt: new Date() },
          include: {
            supplier: true,
            items: { include: { product: true } },
          },
        });

        for (const item of existing.items) {
          await applyStockChange(tx, {
            productId: item.productId,
            quantityChange: item.quantity,
            type: 'PURCHASE',
            reason: `Received ${existing.referenceNo}`,
            referenceType: 'PURCHASE',
            referenceId: existing.id,
            userId,
          });
        }

        return updated;
      });

      res.json({ purchase });
    } catch (err) {
      next(err);
    }
  }
);
