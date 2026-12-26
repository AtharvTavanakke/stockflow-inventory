import { GoogleGenerativeAI } from '@google/generative-ai';
import { prisma } from '../lib/prisma.js';

export interface ReorderSuggestion {
  productId: string;
  sku: string;
  name: string;
  currentStock: number;
  reorderLevel: number;
  recentSold7d: number;
  suggestedQty: number;
  unit: string;
  rationale: string;
}

export interface AiQueryResult {
  mode: 'gemini' | 'rule-based';
  modelLabel: string;
  answer: string;
  suggestions: ReorderSuggestion[];
}

async function gatherLiveContext() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [products, recentSaleItems, pendingPurchases] = await Promise.all([
    prisma.product.findMany({
      where: { active: true },
      include: { category: true, unit: true },
      orderBy: { name: 'asc' },
    }),
    prisma.saleItem.findMany({
      where: { sale: { soldAt: { gte: sevenDaysAgo } } },
      include: { product: true },
    }),
    prisma.purchase.findMany({
      where: { status: 'PENDING' },
      include: { supplier: true, items: { include: { product: true } } },
    }),
  ]);

  const salesByProduct = new Map<string, number>();
  for (const item of recentSaleItems) {
    salesByProduct.set(
      item.productId,
      (salesByProduct.get(item.productId) || 0) + item.quantity
    );
  }

  const totalStockValue = products.reduce(
    (sum, p) => sum + p.currentStock * p.unitPrice,
    0
  );

  const lowStockProducts = products.filter((p) => p.currentStock <= p.reorderLevel);
  const outOfStockProducts = products.filter((p) => p.currentStock === 0);

  const topSelling = products
    .map((p) => ({
      sku: p.sku,
      name: p.name,
      sold7d: salesByProduct.get(p.id) || 0,
      currentStock: p.currentStock,
      unit: p.unit.abbreviation,
    }))
    .filter((x) => x.sold7d > 0)
    .sort((a, b) => b.sold7d - a.sold7d)
    .slice(0, 5);

  const suggestions: ReorderSuggestion[] = lowStockProducts.map((p) => {
    const sold7d = salesByProduct.get(p.id) || 0;
    const dailyVelocity = sold7d / 7;
    const fourteenDayBuffer = Math.ceil(dailyVelocity * 14);
    const targetStock = Math.max(p.reorderLevel * 2, p.reorderLevel + fourteenDayBuffer);
    const suggestedQty = Math.max(5, targetStock - p.currentStock);

    const rationale =
      p.currentStock === 0
        ? `Out of stock; ${sold7d} ${p.unit.abbreviation} sold in last 7 days. Replenish to cover 2-week demand + safety buffer.`
        : `At ${p.currentStock} ${p.unit.abbreviation} (reorder threshold: ${p.reorderLevel}); ${sold7d} sold in 7 days.`;

    return {
      productId: p.id,
      sku: p.sku,
      name: p.name,
      currentStock: p.currentStock,
      reorderLevel: p.reorderLevel,
      recentSold7d: sold7d,
      suggestedQty,
      unit: p.unit.abbreviation,
      rationale,
    };
  });

  return {
    products,
    totalStockValue: Number(totalStockValue.toFixed(2)),
    lowStockProducts,
    outOfStockProducts,
    topSelling,
    pendingPurchases,
    suggestions,
  };
}

function buildRuleBasedAnswer(
  question: string,
  ctx: Awaited<ReturnType<typeof gatherLiveContext>>
): string {
  const q = question.toLowerCase();

  // Check if user is asking about a specific SKU or product name
  const matchedProduct = ctx.products.find(
    (p) =>
      q.includes(p.sku.toLowerCase()) ||
      q.includes(p.name.toLowerCase())
  );
  if (matchedProduct) {
    const status =
      matchedProduct.currentStock === 0
        ? 'OUT OF STOCK'
        : matchedProduct.currentStock <= matchedProduct.reorderLevel
        ? 'LOW STOCK'
        : 'Healthy';
    return `${matchedProduct.name} (${matchedProduct.sku}) currently has ${matchedProduct.currentStock} ${matchedProduct.unit.abbreviation} on hand (reorder level: ${matchedProduct.reorderLevel}, unit price: $${matchedProduct.unitPrice.toFixed(2)}). Status: ${status}.`;
  }

  if (q.includes('value') || q.includes('worth') || q.includes('valuation')) {
    const totalUnits = ctx.products.reduce((s, p) => s + p.currentStock, 0);
    return `Total active inventory value is $${ctx.totalStockValue.toFixed(2)} across ${ctx.products.length} active SKUs (${totalUnits} total units on hand).`;
  }

  if (q.includes('top') || q.includes('best') || q.includes('selling') || q.includes('popular')) {
    if (ctx.topSelling.length === 0) {
      return 'No sales have been recorded in the last 7 days.';
    }
    const lines = ctx.topSelling.map(
      (t, i) => `${i + 1}. ${t.name} (${t.sku}) — ${t.sold7d} ${t.unit} sold (${t.currentStock} left)`
    );
    return `Top-selling products in the last 7 days:\n${lines.join('\n')}`;
  }

  if (q.includes('reorder') || q.includes('order') || q.includes('suggest') || q.includes('buy')) {
    if (ctx.suggestions.length === 0) {
      return 'All active products are currently above their reorder levels. No immediate reorders needed.';
    }
    const lines = ctx.suggestions.map(
      (s) => `• ${s.name} (${s.sku}): reorder ${s.suggestedQty} ${s.unit} — ${s.rationale}`
    );
    return `Recommended reorders (${ctx.suggestions.length} items):\n${lines.join('\n')}`;
  }

  if (q.includes('low') || q.includes('out') || q.includes('alert') || q.includes('short')) {
    if (ctx.lowStockProducts.length === 0) {
      return 'Great news — no products are currently low or out of stock.';
    }
    const lines = ctx.lowStockProducts.map(
      (p) =>
        `• ${p.name} (${p.sku}): ${p.currentStock} ${p.unit.abbreviation} left (threshold: ${p.reorderLevel}) [${p.currentStock === 0 ? 'OUT OF STOCK' : 'LOW'}]`
    );
    return `${ctx.lowStockProducts.length} product(s) need attention (${ctx.outOfStockProducts.length} out of stock):\n${lines.join('\n')}`;
  }

  return `Live Inventory Summary: ${ctx.products.length} active products valued at $${ctx.totalStockValue.toFixed(2)}. ${ctx.lowStockProducts.length} items are at or below reorder level (${ctx.outOfStockProducts.length} out of stock), and ${ctx.pendingPurchases.length} purchase order(s) are pending receipt. Ask about low stock, stock value, top sellers, reorder suggestions, or a specific SKU.`;
}

export async function queryInventoryAi(question: string): Promise<AiQueryResult> {
  const ctx = await gatherLiveContext();
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (apiKey) {
    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

      const compactInventory = ctx.products.map((p) => ({
        sku: p.sku,
        name: p.name,
        category: p.category.name,
        stock: p.currentStock,
        unit: p.unit.abbreviation,
        reorderLevel: p.reorderLevel,
        price: p.unitPrice,
      }));

      const prompt = `You are StockFlow AI, a concise retail inventory assistant. Answer the user's question using ONLY the live database snapshot below. Do not invent numbers. Keep your answer under 140 words.

Live Snapshot:
- Total Active SKUs: ${ctx.products.length}
- Total Stock Value: $${ctx.totalStockValue}
- Out of Stock Count: ${ctx.outOfStockProducts.length}
- Low Stock Count: ${ctx.lowStockProducts.length}
- Top Selling (7d): ${JSON.stringify(ctx.topSelling)}
- Reorder Suggestions: ${JSON.stringify(ctx.suggestions)}
- Products: ${JSON.stringify(compactInventory)}

User question: ${question}`;

      const result = await model.generateContent(prompt);
      const text = result.response.text().trim();
      if (text) {
        return {
          mode: 'gemini',
          modelLabel: 'Gemini AI (Live DB Context)',
          answer: text,
          suggestions: ctx.suggestions,
        };
      }
    } catch (err) {
      console.warn('Gemini API unavailable, falling back to rule-based assistant:', (err as Error).message);
    }
  }

  return {
    mode: 'rule-based',
    modelLabel: 'Rule-Based Demo Assistant (No API Key Required)',
    answer: buildRuleBasedAnswer(question, ctx),
    suggestions: ctx.suggestions,
  };
}
