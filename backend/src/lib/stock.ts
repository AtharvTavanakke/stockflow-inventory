import { Prisma } from '@prisma/client';

export type MovementType = 'OPENING' | 'PURCHASE' | 'SALE' | 'RETURN' | 'ADJUSTMENT';

export class InsufficientStockError extends Error {
  public readonly statusCode = 400;
  constructor(
    public readonly productName: string,
    public readonly sku: string,
    public readonly available: number,
    public readonly requested: number
  ) {
    super(
      `Insufficient stock for ${productName} (${sku}): available ${available}, requested ${requested}.`
    );
    this.name = 'InsufficientStockError';
  }
}

/**
 * Atomically updates Product.currentStock and records a StockMovement inside
 * an active Prisma transaction. Prevents negative stock at all times.
 */
export async function applyStockChange(
  tx: Prisma.TransactionClient,
  params: {
    productId: string;
    quantityChange: number; // positive = in, negative = out
    type: MovementType;
    reason: string;
    referenceType?: string;
    referenceId?: string;
    userId: string;
  }
) {
  const product = await tx.product.findUnique({
    where: { id: params.productId },
  });

  if (!product) {
    throw new Error(`Product not found: ${params.productId}`);
  }

  const nextStock = product.currentStock + params.quantityChange;
  if (nextStock < 0) {
    throw new InsufficientStockError(
      product.name,
      product.sku,
      product.currentStock,
      Math.abs(params.quantityChange)
    );
  }

  const updatedProduct = await tx.product.update({
    where: { id: product.id },
    data: { currentStock: nextStock },
  });

  const movement = await tx.stockMovement.create({
    data: {
      productId: product.id,
      type: params.type,
      quantity: params.quantityChange,
      balanceAfter: nextStock,
      reason: params.reason,
      referenceType: params.referenceType,
      referenceId: params.referenceId,
      userId: params.userId,
    },
  });

  return { product: updatedProduct, movement };
}
