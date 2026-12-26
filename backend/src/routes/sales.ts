import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { applyStockChange } from '../lib/stock.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';

export const salesRouter = Router();

salesRouter.use(requireAuth);

salesRouter.get('/', async (req, res, next) => {
  try {
    const isCashier = req.user!.role === 'CASHIER';
    const sales = await prisma.sale.findMany({
      where: isCashier ? { userId: req.user!.userId } : undefined,
      include: {
        user: { select: { id: true, name: true, role: true } },
        items: { include: { product: { include: { unit: true } } } },
      },
      orderBy: { soldAt: 'desc' },
    });
    res.json({ sales });
  } catch (err) {
    next(err);
  }
});

const createSaleSchema = z.object({
  customerName: z.string().max(100).optional(),
  notes: z.string().max(250).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().positive(),
        unitPrice: z.number().nonnegative().optional(),
      })
    )
    .min(1),
});

salesRouter.post(
  '/',
  requireRole('ADMIN', 'STOREKEEPER', 'CASHIER'),
  async (req, res, next) => {
    try {
      const data = createSaleSchema.parse(req.body);
      const userId = req.user!.userId;
      const referenceNo = `SAL-${Date.now().toString().slice(-6)}`;

      const sale = await prisma.$transaction(async (tx) => {
        // Resolve prices and validate active products
        const resolvedItems: {
          productId: string;
          quantity: number;
          unitPrice: number;
          lineTotal: number;
        }[] = [];

        for (const item of data.items) {
          const prod = await tx.product.findUnique({ where: { id: item.productId } });
          if (!prod || !prod.active) {
            throw new AppError(400, `Product not found or inactive: ${item.productId}`);
          }
          const price = item.unitPrice ?? prod.unitPrice;
          resolvedItems.push({
            productId: prod.id,
            quantity: item.quantity,
            unitPrice: price,
            lineTotal: item.quantity * price,
          });
        }

        const totalAmount = resolvedItems.reduce((sum, i) => sum + i.lineTotal, 0);

        const createdSale = await tx.sale.create({
          data: {
            referenceNo,
            customerName: data.customerName?.trim() || 'Walk-in Customer',
            notes: data.notes?.trim() || null,
            totalAmount,
            status: 'COMPLETED',
            userId,
            items: { create: resolvedItems },
          },
          include: {
            items: { include: { product: true } },
            user: { select: { id: true, name: true, role: true } },
          },
        });

        // Deduct stock atomically; throws InsufficientStockError if any item exceeds stock
        for (const item of resolvedItems) {
          await applyStockChange(tx, {
            productId: item.productId,
            quantityChange: -item.quantity,
            type: 'SALE',
            reason: `Sale ${createdSale.referenceNo}`,
            referenceType: 'SALE',
            referenceId: createdSale.id,
            userId,
          });
        }

        return createdSale;
      });

      res.status(201).json({ sale });
    } catch (err) {
      next(err);
    }
  }
);
