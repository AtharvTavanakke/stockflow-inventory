import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

dashboardRouter.get('/', async (_req, res, next) => {
  try {
    const products = await prisma.product.findMany({
      where: { active: true },
      include: { category: true, unit: true },
    });

    const totalProducts = products.length;
    const totalStockValue = products.reduce(
      (sum, p) => sum + p.currentStock * p.unitPrice,
      0
    );
    const lowStockCount = products.filter(
      (p) => p.currentStock > 0 && p.currentStock <= p.reorderLevel
    ).length;
    const outOfStockCount = products.filter((p) => p.currentStock === 0).length;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const todaySales = await prisma.sale.findMany({
      where: { soldAt: { gte: startOfToday } },
    });
    const todaySalesTotal = todaySales.reduce((sum, s) => sum + s.totalAmount, 0);

    // Stock value by category
    const categoryMap = new Map<string, { categoryId: string; category: string; value: number; units: number }>();
    for (const p of products) {
      const key = p.category.name;
      const existing = categoryMap.get(key) || { categoryId: p.categoryId, category: key, value: 0, units: 0 };
      existing.value += p.currentStock * p.unitPrice;
      existing.units += p.currentStock;
      categoryMap.set(key, existing);
    }

    // 7-day sales trend
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const recentSales = await prisma.sale.findMany({
      where: { soldAt: { gte: sevenDaysAgo } },
      orderBy: { soldAt: 'asc' },
    });

    const salesByDay = new Map<string, number>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      salesByDay.set(key, 0);
    }
    for (const s of recentSales) {
      const key = s.soldAt.toISOString().slice(0, 10);
      salesByDay.set(key, (salesByDay.get(key) || 0) + s.totalAmount);
    }

    const salesTrend = Array.from(salesByDay.entries()).map(([date, total]) => ({
      date: date.slice(5),
      total: Number(total.toFixed(2)),
    }));

    const recentMovements = await prisma.stockMovement.findMany({
      include: {
        product: { include: { unit: true } },
        user: { select: { name: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 8,
    });

    res.json({
      kpis: {
        totalProducts,
        totalStockValue: Number(totalStockValue.toFixed(2)),
        lowStockCount,
        outOfStockCount,
        todaySalesTotal: Number(todaySalesTotal.toFixed(2)),
        todaySalesCount: todaySales.length,
      },
      stockByCategory: Array.from(categoryMap.values()).map((c) => ({
        ...c,
        value: Number(c.value.toFixed(2)),
      })),
      salesTrend,
      recentMovements,
    });
  } catch (err) {
    next(err);
  }
});
