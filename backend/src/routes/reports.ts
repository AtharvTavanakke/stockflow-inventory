import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const reportsRouter = Router();

reportsRouter.use(requireAuth);
reportsRouter.use(requireRole('ADMIN', 'STOREKEEPER', 'PURCHASE_STAFF'));

reportsRouter.get('/inventory', async (req, res, next) => {
  try {
    const categoryId = (req.query.categoryId as string)?.trim() || '';
    const status = (req.query.status as string)?.trim() || '';

    const products = await prisma.product.findMany({
      where: categoryId ? { categoryId } : undefined,
      include: {
        category: true,
        unit: true,
        movements: { select: { quantity: true } },
      },
      orderBy: { name: 'asc' },
    });

    const rows = products
      .map((p) => {
        const ledgerBalance = p.movements.reduce((sum, m) => sum + m.quantity, 0);
        const stockValue = Number((p.currentStock * p.unitPrice).toFixed(2));
        const costValue = Number((p.currentStock * p.costPrice).toFixed(2));
        const stockStatus = !p.active
          ? 'INACTIVE'
          : p.currentStock === 0
          ? 'OUT_OF_STOCK'
          : p.currentStock <= p.reorderLevel
          ? 'LOW_STOCK'
          : 'OK';

        return {
          id: p.id,
          sku: p.sku,
          barcode: p.barcode,
          name: p.name,
          category: p.category.name,
          unit: p.unit.abbreviation,
          unitPrice: p.unitPrice,
          costPrice: p.costPrice,
          reorderLevel: p.reorderLevel,
          openingStock: p.openingStock,
          currentStock: p.currentStock,
          ledgerBalance,
          reconciled: p.currentStock === ledgerBalance,
          stockValue,
          costValue,
          status: stockStatus,
        };
      })
      .filter((r) => (status ? r.status === status : true));

    const summary = {
      totalSkus: rows.length,
      totalUnits: rows.reduce((s, r) => s + r.currentStock, 0),
      totalStockValue: Number(rows.reduce((s, r) => s + r.stockValue, 0).toFixed(2)),
      totalCostValue: Number(rows.reduce((s, r) => s + r.costValue, 0).toFixed(2)),
      allReconciled: rows.every((r) => r.reconciled),
    };

    res.json({ rows, summary });
  } catch (err) {
    next(err);
  }
});
