import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { InsufficientStockError } from '../lib/stock.js';

export class AppError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
    this.name = 'AppError';
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation failed',
      details: err.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
    return;
  }

  if (err instanceof InsufficientStockError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  const prismaErr = err as { code?: string; meta?: { target?: string[] } };
  if (prismaErr?.code === 'P2002') {
    const target = prismaErr.meta?.target?.join(', ') || 'field';
    res.status(409).json({ error: `Duplicate value for unique ${target}` });
    return;
  }
  if (prismaErr?.code === 'P2025') {
    res.status(404).json({ error: 'Record not found' });
    return;
  }

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    console.error('Unhandled error:', err);
  }
  res.status(500).json({
    error: isProd ? 'Internal server error' : (err as Error)?.message || 'Internal server error',
  });
}
