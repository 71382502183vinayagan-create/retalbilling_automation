import { Response } from 'express';
import { z } from 'zod';
import { stringify } from 'csv-stringify/sync';
import { parse } from 'csv-parse/sync';
import { prisma } from '../utils/prisma.js';
import { AuthRequest } from '../middleware/auth.js';
import { createAuditLog } from '../middleware/audit.js';

const productSchema = z.object({
  name: z.string().min(2, 'Product name is required'),
  sku: z.string().min(2, 'SKU is required'),
  barcode: z.string().min(2, 'Barcode is required'),
  categoryId: z.string().optional().nullable(),
  brandId: z.string().optional().nullable(),
  supplierId: z.string().optional().nullable(),
  unit: z.string().default('pcs'),
  purchasePrice: z.number().min(0, 'Purchase price cannot be negative'),
  sellingPrice: z.number().min(0, 'Selling price cannot be negative'),
  taxPercentage: z.number().min(0).default(0),
  discountPercentage: z.number().min(0).max(100).default(0),
  currentStock: z.number().int().min(0).default(0),
  minStockThreshold: z.number().int().min(0).default(5),
  image: z.string().optional().nullable(),
});

export async function getProducts(req: AuthRequest, res: Response) {
  try {
    const { search, categoryId, brandId, supplierId, lowStock, includeDeleted } = req.query;

    const where: any = {};
    if (includeDeleted !== 'true') {
      where.isDeleted = false;
    }

    if (search) {
      const q = String(search).trim();
      where.OR = [
        { name: { contains: q } },
        { sku: { contains: q } },
        { barcode: { contains: q } },
      ];
    }

    if (categoryId) where.categoryId = String(categoryId);
    if (brandId) where.brandId = String(brandId);
    if (supplierId) where.supplierId = String(supplierId);

    if (lowStock === 'true') {
      where.currentStock = { lte: prisma.product.fields.minStockThreshold };
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        category: true,
        brand: true,
        supplier: true,
      },
      orderBy: { name: 'asc' },
    });

    return res.json(products);
  } catch (error) {
    console.error('getProducts error:', error);
    return res.status(500).json({ error: 'Failed to fetch products' });
  }
}

export async function getProductByBarcode(req: AuthRequest, res: Response) {
  try {
    const { barcode } = req.params;
    const product = await prisma.product.findFirst({
      where: {
        barcode: barcode.trim(),
        isDeleted: false,
      },
      include: { category: true, brand: true },
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found for scanned barcode' });
    }

    return res.json(product);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to lookup barcode' });
  }
}

export async function getProductById(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: { category: true, brand: true, supplier: true },
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    return res.json(product);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch product' });
  }
}

export async function createProduct(req: AuthRequest, res: Response) {
  try {
    const data = productSchema.parse(req.body);

    const existingSKU = await prisma.product.findFirst({
      where: { sku: data.sku.trim(), isDeleted: false },
    });
    if (existingSKU) {
      return res.status(400).json({ error: 'Product with this SKU already exists' });
    }

    const existingBarcode = await prisma.product.findFirst({
      where: { barcode: data.barcode.trim(), isDeleted: false },
    });
    if (existingBarcode) {
      return res.status(400).json({ error: 'Product with this Barcode already exists' });
    }

    const product = await prisma.product.create({
      data: {
        name: data.name.trim(),
        sku: data.sku.trim(),
        barcode: data.barcode.trim(),
        categoryId: data.categoryId || null,
        brandId: data.brandId || null,
        supplierId: data.supplierId || null,
        unit: data.unit,
        purchasePrice: data.purchasePrice,
        sellingPrice: data.sellingPrice,
        taxPercentage: data.taxPercentage,
        discountPercentage: data.discountPercentage,
        currentStock: data.currentStock,
        minStockThreshold: data.minStockThreshold,
        image: data.image || null,
      },
      include: { category: true, brand: true, supplier: true },
    });

    if (data.currentStock > 0) {
      await prisma.inventoryTransaction.create({
        data: {
          productId: product.id,
          type: 'STOCK_IN',
          quantity: data.currentStock,
          referenceNote: 'Initial Product Stock',
          userId: req.user?.id,
        },
      });
    }

    await createAuditLog(req.user?.id, 'CREATE_PRODUCT', 'Product', product.id, `Created product ${product.name}`, req.ip);

    return res.status(201).json(product);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    return res.status(500).json({ error: 'Failed to create product' });
  }
}

export async function updateProduct(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const data = productSchema.partial().parse(req.body);

    const existingProduct = await prisma.product.findUnique({ where: { id } });
    if (!existingProduct) {
      return res.status(404).json({ error: 'Product not found' });
    }

    if (data.sku && data.sku !== existingProduct.sku) {
      const dupSKU = await prisma.product.findFirst({
        where: { sku: data.sku.trim(), id: { not: id }, isDeleted: false },
      });
      if (dupSKU) return res.status(400).json({ error: 'Product with this SKU already exists' });
    }

    if (data.barcode && data.barcode !== existingProduct.barcode) {
      const dupBarcode = await prisma.product.findFirst({
        where: { barcode: data.barcode.trim(), id: { not: id }, isDeleted: false },
      });
      if (dupBarcode) return res.status(400).json({ error: 'Product with this Barcode already exists' });
    }

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: {
        ...data,
        sku: data.sku ? data.sku.trim() : undefined,
        barcode: data.barcode ? data.barcode.trim() : undefined,
        name: data.name ? data.name.trim() : undefined,
      },
      include: { category: true, brand: true, supplier: true },
    });

    await createAuditLog(req.user?.id, 'UPDATE_PRODUCT', 'Product', id, `Updated product ${updatedProduct.name}`, req.ip);

    return res.json(updatedProduct);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    return res.status(500).json({ error: 'Failed to update product' });
  }
}

export async function deleteProduct(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Soft delete to preserve historical invoices & sales reports
    await prisma.product.update({
      where: { id },
      data: { isDeleted: true },
    });

    await createAuditLog(req.user?.id, 'DELETE_PRODUCT', 'Product', id, `Soft-deleted product ${product.name}`, req.ip);

    return res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to delete product' });
  }
}

export async function exportProductsCSV(req: AuthRequest, res: Response) {
  try {
    const products = await prisma.product.findMany({
      where: { isDeleted: false },
      include: { category: true, brand: true, supplier: true },
      orderBy: { name: 'asc' },
    });

    const rows = products.map((p) => ({
      ID: p.id,
      Name: p.name,
      SKU: p.sku,
      Barcode: p.barcode,
      Category: p.category?.name || '',
      Brand: p.brand?.name || '',
      Supplier: p.supplier?.name || '',
      Unit: p.unit,
      PurchasePrice: p.purchasePrice,
      SellingPrice: p.sellingPrice,
      TaxPercentage: p.taxPercentage,
      DiscountPercentage: p.discountPercentage,
      CurrentStock: p.currentStock,
      MinStockThreshold: p.minStockThreshold,
    }));

    const csvData = stringify(rows, { header: true });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="products_export.csv"');
    return res.send(csvData);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to export CSV' });
  }
}

export async function importProductsCSV(req: AuthRequest, res: Response) {
  try {
    if (!req.body.csvData) {
      return res.status(400).json({ error: 'csvData string is required' });
    }

    const records = parse(req.body.csvData, { columns: true, skip_empty_lines: true });
    let createdCount = 0;
    let errorCount = 0;

    for (const record of records) {
      try {
        if (!record.Name || !record.SKU || !record.Barcode || !record.SellingPrice) continue;

        const existing = await prisma.product.findFirst({
          where: { OR: [{ sku: record.SKU.trim() }, { barcode: record.Barcode.trim() }] },
        });

        if (existing) {
          errorCount++;
          continue;
        }

        await prisma.product.create({
          data: {
            name: String(record.Name).trim(),
            sku: String(record.SKU).trim(),
            barcode: String(record.Barcode).trim(),
            unit: record.Unit || 'pcs',
            purchasePrice: parseFloat(record.PurchasePrice) || 0,
            sellingPrice: parseFloat(record.SellingPrice) || 0,
            taxPercentage: parseFloat(record.TaxPercentage) || 0,
            discountPercentage: parseFloat(record.DiscountPercentage) || 0,
            currentStock: parseInt(record.CurrentStock) || 0,
            minStockThreshold: parseInt(record.MinStockThreshold) || 5,
          },
        });
        createdCount++;
      } catch (err) {
        errorCount++;
      }
    }

    await createAuditLog(req.user?.id, 'IMPORT_PRODUCTS_CSV', 'Product', undefined, `Imported ${createdCount} products from CSV`, req.ip);

    return res.json({ message: `Successfully imported ${createdCount} products (${errorCount} skipped/duplicates)` });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to parse CSV input' });
  }
}
