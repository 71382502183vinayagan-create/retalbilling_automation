import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma.js';
import { AuthRequest } from '../middleware/auth.js';
import { createAuditLog } from '../middleware/audit.js';

const adjustStockSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  type: z.enum(['STOCK_IN', 'STOCK_OUT', 'ADJUSTMENT', 'DAMAGED']),
  quantity: z.number().int().positive('Quantity must be a positive integer'),
  referenceNote: z.string().optional(),
});

export async function getInventoryOverview(req: AuthRequest, res: Response) {
  try {
    const products = await prisma.product.findMany({
      where: { isDeleted: false },
      select: {
        id: true,
        name: true,
        sku: true,
        barcode: true,
        currentStock: true,
        minStockThreshold: true,
        purchasePrice: true,
        sellingPrice: true,
        unit: true,
        category: { select: { name: true } },
      },
      orderBy: { name: 'asc' },
    });

    const lowStockProducts = products.filter((p) => p.currentStock <= p.minStockThreshold);

    let totalValuation = 0;
    let totalItems = 0;
    for (const p of products) {
      totalValuation += p.currentStock * p.purchasePrice;
      totalItems += p.currentStock;
    }

    return res.json({
      totalProducts: products.length,
      totalStockCount: totalItems,
      inventoryValuation: Math.round(totalValuation * 100) / 100,
      lowStockCount: lowStockProducts.length,
      products,
      lowStockProducts,
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch inventory overview' });
  }
}

export async function getLowStockAlerts(req: AuthRequest, res: Response) {
  try {
    const allProducts = await prisma.product.findMany({
      where: { isDeleted: false },
      include: { category: true, brand: true, supplier: true },
    });

    const lowStock = allProducts.filter((p) => p.currentStock <= p.minStockThreshold);
    return res.json(lowStock);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch low stock alerts' });
  }
}

export async function getInventoryTransactions(req: AuthRequest, res: Response) {
  try {
    const { productId, type } = req.query;

    const where: any = {};
    if (productId) where.productId = String(productId);
    if (type) where.type = String(type);

    const transactions = await prisma.inventoryTransaction.findMany({
      where,
      include: {
        product: { select: { id: true, name: true, sku: true, barcode: true, unit: true } },
        user: { select: { id: true, name: true, username: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    return res.json(transactions);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch inventory transactions' });
  }
}

export async function adjustInventoryStock(req: AuthRequest, res: Response) {
  try {
    const { productId, type, quantity, referenceNote } = adjustStockSchema.parse(req.body);

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product || product.isDeleted) {
      return res.status(404).json({ error: 'Product not found' });
    }

    let stockDelta = quantity;
    if (type === 'STOCK_OUT' || type === 'DAMAGED') {
      stockDelta = -quantity;
    }

    const newStock = product.currentStock + stockDelta;
    if (newStock < 0) {
      // Check store settings if negative inventory is allowed
      const settings = await prisma.storeSettings.findFirst();
      if (!settings?.enableNegativeStock) {
        return res.status(400).json({ error: `Insufficient stock! Current stock is ${product.currentStock}.` });
      }
    }

    const updatedProduct = await prisma.$transaction(async (tx) => {
      const p = await tx.product.update({
        where: { id: productId },
        data: { currentStock: newStock },
      });

      await tx.inventoryTransaction.create({
        data: {
          productId,
          type,
          quantity: stockDelta,
          referenceNote: referenceNote || `Manual ${type}`,
          userId: req.user?.id,
        },
      });

      return p;
    });

    await createAuditLog(
      req.user?.id,
      'ADJUST_INVENTORY',
      'Product',
      productId,
      `Adjusted stock for ${product.name} by ${stockDelta} (Type: ${type}, New Stock: ${newStock})`,
      req.ip
    );

    return res.json({
      message: 'Stock updated successfully',
      productId,
      previousStock: product.currentStock,
      newStock: updatedProduct.currentStock,
      type,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    return res.status(500).json({ error: error.message || 'Failed to adjust inventory' });
  }
}
