import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

export const alertsRouter = Router();

alertsRouter.use(requireAuth);

alertsRouter.get('/', async (_req, res, next) => {
  try {
    const products = await prisma.product.findMany({
      where: { active: true },
      include: { category: true, unit: true },
      orderBy: { currentStock: 'asc' },
    });

    const alerts = products
      .filter((p) => p.currentStock <= p.reorderLevel)
      .map((p) => {
        const severity = p.currentStock === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK';
        const targetStock = Math.max(p.reorderLevel * 2, p.reorderLevel + 10);
        const suggestedReorderQty = Math.max(1, targetStock - p.currentStock);
        return {
          id: p.id,
          sku: p.sku,
          name: p.name,
          category: p.category.name,
          unit: p.unit.abbreviation,
          currentStock: p.currentStock,
          reorderLevel: p.reorderLevel,
          unitPrice: p.unitPrice,
          costPrice: p.costPrice,
          severity,
          suggestedReorderQty,
        };
      });

    res.json({
      alerts,
      summary: {
        outOfStockCount: alerts.filter((a) => a.severity === 'OUT_OF_STOCK').length,
        lowStockCount: alerts.filter((a) => a.severity === 'LOW_STOCK').length,
        totalAlerts: alerts.length,
      },
    });
  } catch (err) {
    next(err);
  }
});
