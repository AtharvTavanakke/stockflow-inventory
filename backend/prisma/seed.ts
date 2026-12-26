import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding StockFlow database...');

  // Clear existing data in dependency order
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
  await prisma.shopSettings.deleteMany();

  const passwordHash = await bcrypt.hash('DemoUser@2026', 10);

  const [admin, storekeeper, purchaseStaff, cashier] = await Promise.all([
    prisma.user.create({
      data: {
        name: 'Aarav Mehta',
        email: 'admin@stockflow.demo',
        passwordHash,
        role: 'ADMIN',
      },
    }),
    prisma.user.create({
      data: {
        name: 'Priya Nair',
        email: 'storekeeper@stockflow.demo',
        passwordHash,
        role: 'STOREKEEPER',
      },
    }),
    prisma.user.create({
      data: {
        name: 'Rohan Das',
        email: 'purchase@stockflow.demo',
        passwordHash,
        role: 'PURCHASE_STAFF',
      },
    }),
    prisma.user.create({
      data: {
        name: 'Neha Kapoor',
        email: 'cashier@stockflow.demo',
        passwordHash,
        role: 'CASHIER',
      },
    }),
  ]);

  await prisma.shopSettings.create({
    data: {
      id: 'default',
      shopName: 'StockFlow Mart & Essentials',
      currency: 'USD',
      lowStockNote: 'Review low-stock alerts daily at 9:00 AM',
    },
  });

  const [catGroceries, catBeverages, catElectronics, catStationery] = await Promise.all([
    prisma.category.create({ data: { name: 'Groceries', description: 'Daily staples and pantry items' } }),
    prisma.category.create({ data: { name: 'Beverages', description: 'Tea, coffee, juices, and bottled water' } }),
    prisma.category.create({ data: { name: 'Electronics', description: 'Cables, batteries, and small accessories' } }),
    prisma.category.create({ data: { name: 'Stationery', description: 'Notebooks, pens, and office supplies' } }),
  ]);

  const [unitPcs, unitKg, unitLitre, unitBox] = await Promise.all([
    prisma.unit.create({ data: { name: 'Pieces', abbreviation: 'pcs' } }),
    prisma.unit.create({ data: { name: 'Kilograms', abbreviation: 'kg' } }),
    prisma.unit.create({ data: { name: 'Litres', abbreviation: 'L' } }),
    prisma.unit.create({ data: { name: 'Boxes', abbreviation: 'box' } }),
  ]);

  const [supFresh, supTech, supBev] = await Promise.all([
    prisma.supplier.create({
      data: {
        name: 'FreshMart Wholesale',
        contactName: 'Vikram Rao',
        email: 'orders@freshmart.demo',
        phone: '+1-555-0101',
        address: '42 Market Yard, Sector 5',
      },
    }),
    prisma.supplier.create({
      data: {
        name: 'TechGear Distributors',
        contactName: 'Elena Chen',
        email: 'supply@techgear.demo',
        phone: '+1-555-0102',
        address: '18 Industrial Park, Unit B',
      },
    }),
    prisma.supplier.create({
      data: {
        name: 'Metro Beverage Co',
        contactName: 'Samir Patel',
        email: 'dispatch@metrobev.demo',
        phone: '+1-555-0103',
        address: '77 Harbor Road',
      },
    }),
  ]);

  const productDefs = [
    { sku: 'GRO-101', barcode: '890101001', name: 'Basmati Rice (Premium)', categoryId: catGroceries.id, unitId: unitKg.id, unitPrice: 3.5, costPrice: 2.4, reorderLevel: 20, openingStock: 50 },
    { sku: 'GRO-102', barcode: '890101002', name: 'Organic Brown Sugar', categoryId: catGroceries.id, unitId: unitKg.id, unitPrice: 2.8, costPrice: 1.9, reorderLevel: 15, openingStock: 12 }, // Low stock
    { sku: 'GRO-103', barcode: '890101003', name: 'Extra Virgin Olive Oil', categoryId: catGroceries.id, unitId: unitLitre.id, unitPrice: 11.0, costPrice: 7.5, reorderLevel: 10, openingStock: 24 },
    { sku: 'BEV-201', barcode: '890201001', name: 'Assam Black Tea Pack', categoryId: catBeverages.id, unitId: unitBox.id, unitPrice: 4.5, costPrice: 3.0, reorderLevel: 12, openingStock: 30 },
    { sku: 'BEV-202', barcode: '890201002', name: 'Cold Brew Coffee Bottle', categoryId: catBeverages.id, unitId: unitPcs.id, unitPrice: 3.25, costPrice: 2.0, reorderLevel: 15, openingStock: 8 }, // Low stock
    { sku: 'BEV-203', barcode: '890201003', name: 'Green Tea Citrus Box', categoryId: catBeverages.id, unitId: unitBox.id, unitPrice: 5.0, costPrice: 3.2, reorderLevel: 10, openingStock: 5 }, // Will become 0 after sale (Out of stock)
    { sku: 'ELE-301', barcode: '890301001', name: 'USB-C Fast Charge Cable 1m', categoryId: catElectronics.id, unitId: unitPcs.id, unitPrice: 12.0, costPrice: 6.5, reorderLevel: 10, openingStock: 25 },
    { sku: 'ELE-302', barcode: '890301002', name: 'AA Alkaline Batteries (4-Pack)', categoryId: catElectronics.id, unitId: unitBox.id, unitPrice: 6.0, costPrice: 3.5, reorderLevel: 12, openingStock: 6 }, // Low stock
    { sku: 'ELE-303', barcode: '890301003', name: 'Wireless Optical Mouse', categoryId: catElectronics.id, unitId: unitPcs.id, unitPrice: 18.5, costPrice: 11.0, reorderLevel: 8, openingStock: 14 },
    { sku: 'STA-401', barcode: '890401001', name: 'A4 Ruled Notebook (200pg)', categoryId: catStationery.id, unitId: unitPcs.id, unitPrice: 3.0, costPrice: 1.6, reorderLevel: 15, openingStock: 40 },
    { sku: 'STA-402', barcode: '890401002', name: 'Gel Pen Blue (Box of 10)', categoryId: catStationery.id, unitId: unitBox.id, unitPrice: 4.2, costPrice: 2.3, reorderLevel: 10, openingStock: 18 },
    { sku: 'STA-403', barcode: '890401003', name: 'Sticky Notes Neon Pack', categoryId: catStationery.id, unitId: unitPcs.id, unitPrice: 1.8, costPrice: 0.9, reorderLevel: 12, openingStock: 4 }, // Low stock
  ];

  const products: Record<string, { id: string; sku: string; name: string; unitPrice: number; costPrice: number; currentStock: number }> = {};

  for (const def of productDefs) {
    const prod = await prisma.product.create({
      data: {
        ...def,
        currentStock: def.openingStock,
      },
    });
    products[prod.sku] = prod;

    if (def.openingStock > 0) {
      await prisma.stockMovement.create({
        data: {
          productId: prod.id,
          type: 'OPENING',
          quantity: def.openingStock,
          balanceAfter: def.openingStock,
          reason: 'Initial opening stock',
          referenceType: 'PRODUCT',
          referenceId: prod.id,
          userId: admin.id,
          createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        },
      });
    }
  }

  // Helper for transactional-like seed movements
  async function recordSeedMovement(
    sku: string,
    type: 'PURCHASE' | 'SALE' | 'RETURN' | 'ADJUSTMENT',
    quantity: number,
    reason: string,
    referenceType: string,
    referenceId: string,
    userId: string,
    daysAgo: number
  ) {
    const p = products[sku];
    p.currentStock += quantity;
    await prisma.product.update({
      where: { id: p.id },
      data: { currentStock: p.currentStock },
    });
    await prisma.stockMovement.create({
      data: {
        productId: p.id,
        type,
        quantity,
        balanceAfter: p.currentStock,
        reason,
        referenceType,
        referenceId,
        userId,
        createdAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
      },
    });
  }

  // Received Purchase #1
  const po1 = await prisma.purchase.create({
    data: {
      referenceNo: 'PO-2026-001',
      supplierId: supTech.id,
      status: 'RECEIVED',
      totalAmount: 195.0,
      notes: 'Monthly electronics restock',
      userId: purchaseStaff.id,
      orderedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      receivedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      items: {
        create: [
          { productId: products['ELE-301'].id, quantity: 20, unitCost: 6.5, lineTotal: 130.0 },
          { productId: products['ELE-303'].id, quantity: 5, unitCost: 13.0, lineTotal: 65.0 },
        ],
      },
    },
  });
  await recordSeedMovement('ELE-301', 'PURCHASE', 20, `Received ${po1.referenceNo}`, 'PURCHASE', po1.id, storekeeper.id, 4);
  await recordSeedMovement('ELE-303', 'PURCHASE', 5, `Received ${po1.referenceNo}`, 'PURCHASE', po1.id, storekeeper.id, 4);

  // Pending Purchase #2 (ready to receive in demo!)
  await prisma.purchase.create({
    data: {
      referenceNo: 'PO-2026-002',
      supplierId: supFresh.id,
      status: 'PENDING',
      totalAmount: 95.0,
      notes: 'Urgent brown sugar & rice replenishment',
      userId: purchaseStaff.id,
      orderedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      items: {
        create: [
          { productId: products['GRO-102'].id, quantity: 25, unitCost: 1.9, lineTotal: 47.5 },
          { productId: products['GRO-101'].id, quantity: 20, unitCost: 2.375, lineTotal: 47.5 },
        ],
      },
    },
  });

  // Sales over the last 5 days
  const salesData = [
    {
      ref: 'SAL-2026-001',
      customer: 'Walk-in Customer',
      daysAgo: 4,
      items: [
        { sku: 'GRO-101', qty: 8, price: 3.5 },
        { sku: 'BEV-201', qty: 4, price: 4.5 },
      ],
    },
    {
      ref: 'SAL-2026-002',
      customer: 'Sunrise Cafe',
      daysAgo: 3,
      items: [
        { sku: 'BEV-203', qty: 5, price: 5.0 }, // Takes BEV-203 to 0 (Out of stock!)
        { sku: 'GRO-103', qty: 3, price: 11.0 },
      ],
    },
    {
      ref: 'SAL-2026-003',
      customer: 'Campus Office',
      daysAgo: 2,
      items: [
        { sku: 'STA-401', qty: 10, price: 3.0 },
        { sku: 'ELE-301', qty: 6, price: 12.0 },
      ],
    },
    {
      ref: 'SAL-2026-004',
      customer: 'Walk-in Customer',
      daysAgo: 0, // Today's sale!
      items: [
        { sku: 'ELE-303', qty: 2, price: 18.5 },
        { sku: 'BEV-202', qty: 3, price: 3.25 },
      ],
    },
  ];

  for (const s of salesData) {
    const totalAmount = s.items.reduce((acc, i) => acc + i.qty * i.price, 0);
    const sale = await prisma.sale.create({
      data: {
        referenceNo: s.ref,
        customerName: s.customer,
        totalAmount,
        status: 'COMPLETED',
        userId: cashier.id,
        soldAt: new Date(Date.now() - s.daysAgo * 24 * 60 * 60 * 1000),
        items: {
          create: s.items.map((i) => ({
            productId: products[i.sku].id,
            quantity: i.qty,
            unitPrice: i.price,
            lineTotal: i.qty * i.price,
          })),
        },
      },
    });

    for (const i of s.items) {
      await recordSeedMovement(i.sku, 'SALE', -i.qty, `Sale ${sale.referenceNo}`, 'SALE', sale.id, cashier.id, s.daysAgo);
    }
  }

  // Manual stock adjustment (damaged item write-off)
  const adj = await prisma.stockAdjustment.create({
    data: {
      productId: products['GRO-103'].id,
      quantityChange: -1,
      type: 'ADJUSTMENT',
      reason: '1 bottle damaged during shelf restocking',
      referenceNo: 'ADJ-2026-001',
      userId: storekeeper.id,
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    },
  });
  await recordSeedMovement(
    'GRO-103',
    'ADJUSTMENT',
    -1,
    '1 bottle damaged during shelf restocking',
    'ADJUSTMENT',
    adj.id,
    storekeeper.id,
    1
  );

  console.log('Seed completed successfully!');
  console.log('Demo accounts created (password: DemoUser@2026):');
  console.log('  - admin@stockflow.demo (ADMIN)');
  console.log('  - storekeeper@stockflow.demo (STOREKEEPER)');
  console.log('  - purchase@stockflow.demo (PURCHASE_STAFF)');
  console.log('  - cashier@stockflow.demo (CASHIER)');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
