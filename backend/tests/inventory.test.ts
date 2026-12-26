import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { hashPassword } from '../src/lib/auth.js';

const app = createApp();

let adminToken = '';
let cashierToken = '';
let categoryId = '';
let unitId = '';
let supplierId = '';
let createdProductId = '';

beforeAll(async () => {
  await prisma.stockMovement.deleteMany();
  await prisma.stockAdjustment.deleteMany();
  await prisma.saleItem.deleteMany();
  await prisma.sale.deleteMany();
  await prisma.purchaseItem.deleteMany();
  await prisma.purchase.deleteMany();
  await prisma.product.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.category.deleteMany();
  await prisma.unit.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await hashPassword('TestPass123!');
  await prisma.user.create({
    data: {
      name: 'Test Admin',
      email: 'testadmin@stockflow.demo',
      passwordHash,
      role: 'ADMIN',
    },
  });
  await prisma.user.create({
    data: {
      name: 'Test Cashier',
      email: 'testcashier@stockflow.demo',
      passwordHash,
      role: 'CASHIER',
    },
  });

  const cat = await prisma.category.create({ data: { name: 'Test Electronics' } });
  const unit = await prisma.unit.create({ data: { name: 'Pieces', abbreviation: 'pcs' } });
  const sup = await prisma.supplier.create({ data: { name: 'Test Supplier' } });
  categoryId = cat.id;
  unitId = unit.id;
  supplierId = sup.id;

  const adminLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'testadmin@stockflow.demo', password: 'TestPass123!' });
  adminToken = adminLogin.body.token;

  const cashierLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'testcashier@stockflow.demo', password: 'TestPass123!' });
  cashierToken = cashierLogin.body.token;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('StockFlow Business Rules & RBAC', () => {
  it('enforces role-based access control (Cashier cannot create products or view reports)', async () => {
    const prodRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({
        sku: 'BLK-001',
        name: 'Blocked Product',
        categoryId,
        unitId,
        unitPrice: 10,
      });
    expect(prodRes.status).toBe(403);

    const repRes = await request(app)
      .get('/api/reports/inventory')
      .set('Authorization', `Bearer ${cashierToken}`);
    expect(repRes.status).toBe(403);
  });

  it('creates product with opening stock and records OPENING movement', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        sku: 'TST-100',
        name: 'Test USB Hub',
        categoryId,
        unitId,
        unitPrice: 20,
        costPrice: 12,
        reorderLevel: 10,
        openingStock: 5,
      });

    expect(res.status).toBe(201);
    expect(res.body.product.currentStock).toBe(5);
    createdProductId = res.body.product.id;

    const movRes = await request(app)
      .get(`/api/movements?productId=${createdProductId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(movRes.status).toBe(200);
    expect(movRes.body.movements).toHaveLength(1);
    expect(movRes.body.movements[0].type).toBe('OPENING');
    expect(movRes.body.movements[0].quantity).toBe(5);
  });

  it('receives a purchase and increases stock transactionally', async () => {
    const createPo = await request(app)
      .post('/api/purchases')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        supplierId,
        items: [{ productId: createdProductId, quantity: 20, unitCost: 12 }],
      });
    expect(createPo.status).toBe(201);
    expect(createPo.body.purchase.status).toBe('PENDING');

    const receivePo = await request(app)
      .post(`/api/purchases/${createPo.body.purchase.id}/receive`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(receivePo.status).toBe(200);
    expect(receivePo.body.purchase.status).toBe('RECEIVED');

    const prods = await request(app)
      .get('/api/products?search=TST-100')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(prods.body.products[0].currentStock).toBe(25);
  });

  it('blocks sales exceeding available stock and prevents negative stock', async () => {
    const badSale = await request(app)
      .post('/api/sales')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({
        customerName: 'Over Buyer',
        items: [{ productId: createdProductId, quantity: 100 }],
      });
    expect(badSale.status).toBe(400);
    expect(badSale.body.error).toContain('Insufficient stock');

    const prods = await request(app)
      .get('/api/products?search=TST-100')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(prods.body.products[0].currentStock).toBe(25);
  });

  it('records valid sale, triggers low-stock alert at threshold, and reconciles ledger', async () => {
    // Sell 18 units -> stock drops from 25 to 7 (<= reorderLevel 10)
    const saleRes = await request(app)
      .post('/api/sales')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({
        customerName: 'Valid Buyer',
        items: [{ productId: createdProductId, quantity: 18 }],
      });
    expect(saleRes.status).toBe(201);

    const alertsRes = await request(app)
      .get('/api/alerts')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(alertsRes.status).toBe(200);
    const alert = alertsRes.body.alerts.find((a: { sku: string }) => a.sku === 'TST-100');
    expect(alert).toBeDefined();
    expect(alert.severity).toBe('LOW_STOCK');
    expect(alert.currentStock).toBe(7);

    // Manual adjustment (+2) with reason
    const adjRes = await request(app)
      .post('/api/adjustments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        productId: createdProductId,
        quantityChange: 2,
        type: 'SALE_RETURN',
        reason: 'Customer returned 2 unopened units',
      });
    expect(adjRes.status).toBe(201);

    // Reconciliation check: 5 + 20 - 18 + 2 = 9
    const recRes = await request(app)
      .get('/api/movements/reconcile')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(recRes.status).toBe(200);
    expect(recRes.body.allReconciled).toBe(true);
    expect(recRes.body.items[0].currentStock).toBe(9);
    expect(recRes.body.items[0].ledgerBalance).toBe(9);
  });

  it('answers inventory questions via AI helper fallback when no API key is set', async () => {
    const aiRes = await request(app)
      .post('/api/ai/query')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ question: 'Which products are low on stock?' });

    expect(aiRes.status).toBe(200);
    expect(aiRes.body.mode).toBe('rule-based');
    expect(aiRes.body.answer).toContain('TST-100');
  });
});
