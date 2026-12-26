import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const suppliersRouter = Router();

suppliersRouter.use(requireAuth);

suppliersRouter.get('/', async (req, res, next) => {
  try {
    const search = (req.query.search as string)?.trim() || '';
    const suppliers = await prisma.supplier.findMany({
      where: search
        ? {
            OR: [
              { name: { contains: search } },
              { contactName: { contains: search } },
              { email: { contains: search } },
            ],
          }
        : undefined,
      include: { _count: { select: { purchases: true } } },
      orderBy: { name: 'asc' },
    });
    res.json({ suppliers });
  } catch (err) {
    next(err);
  }
});

const supplierSchema = z.object({
  name: z.string().min(2).max(100),
  contactName: z.string().max(80).optional().nullable(),
  email: z.string().email().optional().or(z.literal('')).nullable(),
  phone: z.string().max(30).optional().nullable(),
  address: z.string().max(200).optional().nullable(),
  active: z.boolean().optional(),
});

suppliersRouter.post(
  '/',
  requireRole('ADMIN', 'PURCHASE_STAFF'),
  async (req, res, next) => {
    try {
      const data = supplierSchema.parse(req.body);
      const supplier = await prisma.supplier.create({
        data: {
          name: data.name.trim(),
          contactName: data.contactName?.trim() || null,
          email: data.email?.trim() || null,
          phone: data.phone?.trim() || null,
          address: data.address?.trim() || null,
          active: data.active ?? true,
        },
      });
      res.status(201).json({ supplier });
    } catch (err) {
      next(err);
    }
  }
);

suppliersRouter.put(
  '/:id',
  requireRole('ADMIN', 'PURCHASE_STAFF'),
  async (req, res, next) => {
    try {
      const data = supplierSchema.parse(req.body);
      const supplier = await prisma.supplier.update({
        where: { id: String(req.params.id) },
        data: {
          name: data.name.trim(),
          contactName: data.contactName?.trim() || null,
          email: data.email?.trim() || null,
          phone: data.phone?.trim() || null,
          address: data.address?.trim() || null,
          active: data.active ?? true,
        },
      });
      res.json({ supplier });
    } catch (err) {
      next(err);
    }
  }
);

suppliersRouter.patch(
  '/:id/toggle',
  requireRole('ADMIN', 'PURCHASE_STAFF'),
  async (req, res, next) => {
    try {
      const existing = await prisma.supplier.findUniqueOrThrow({ where: { id: String(req.params.id) } });
      const supplier = await prisma.supplier.update({
        where: { id: existing.id },
        data: { active: !existing.active },
      });
      res.json({ supplier });
    } catch (err) {
      next(err);
    }
  }
);
