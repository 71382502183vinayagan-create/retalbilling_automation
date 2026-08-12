import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma.js';
import { AuthRequest } from '../middleware/auth.js';
import { createAuditLog } from '../middleware/audit.js';
import { calculateLineItem, calculateInvoiceTotals } from '../utils/money.js';
import { generateInvoicePDF } from '../utils/pdf.js';

const createInvoiceItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive(),
  unitPrice: z.number().min(0),
  discountPercentage: z.number().min(0).max(100).optional(),
  fixedDiscount: z.number().min(0).optional(),
  taxPercentage: z.number().min(0).optional(),
});

const createInvoiceSchema = z.object({
  customerId: z.string().optional().nullable(),
  items: z.array(createInvoiceItemSchema).min(1, 'Cart cannot be empty'),
  billDiscount: z.number().min(0).optional().default(0),
  paymentMethod: z.enum(['CASH', 'UPI', 'CREDIT_CARD', 'DEBIT_CARD', 'OTHER']).default('CASH'),
  amountPaid: z.number().min(0),
  notes: z.string().optional().nullable(),
});

/**
 * Generates a unique sequential invoice number: e.g. INV-20260812-0002
 */
async function generateUniqueInvoiceNumber(): Promise<string> {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `INV-${dateStr}-`;

  const lastInvoice = await prisma.invoice.findFirst({
    where: { invoiceNumber: { startsWith: prefix } },
    orderBy: { invoiceNumber: 'desc' },
  });

  let nextSeq = 1;
  if (lastInvoice) {
    const parts = lastInvoice.invoiceNumber.split('-');
    const lastSeq = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastSeq)) nextSeq = lastSeq + 1;
  }

  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}

export async function createInvoice(req: AuthRequest, res: Response) {
  try {
    const data = createInvoiceSchema.parse(req.body);
    const cashierId = req.user?.id;
    if (!cashierId) return res.status(401).json({ error: 'Cashier ID missing' });

    const settings = await prisma.storeSettings.findFirst();
    const allowNegativeStock = settings?.enableNegativeStock ?? false;

    // 1. Fetch & validate all products
    const productIds = data.items.map((i) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isDeleted: false },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    // Check availability & build line calculations
    const calculatedItems: any[] = [];
    for (const itemInput of data.items) {
      const product = productMap.get(itemInput.productId);
      if (!product) {
        return res.status(400).json({ error: `Product not found or inactive: ${itemInput.productId}` });
      }

      if (!allowNegativeStock && product.currentStock < itemInput.quantity) {
        return res.status(400).json({
          error: `Insufficient stock for product "${product.name}". Available: ${product.currentStock}, Requested: ${itemInput.quantity}`,
        });
      }

      const calculated = calculateLineItem({
        quantity: itemInput.quantity,
        unitPrice: itemInput.unitPrice || product.sellingPrice,
        discountPercentage: itemInput.discountPercentage ?? product.discountPercentage,
        fixedDiscount: itemInput.fixedDiscount,
        taxPercentage: itemInput.taxPercentage ?? product.taxPercentage,
      });

      calculatedItems.push({
        productId: product.id,
        productName: product.name,
        product,
        ...calculated,
      });
    }

    // Calculate invoice financial totals
    const totals = calculateInvoiceTotals(calculatedItems, data.billDiscount);

    if (data.amountPaid < totals.grandTotal && data.paymentMethod === 'CASH') {
      return res.status(400).json({
        error: `Amount paid ($${data.amountPaid.toFixed(2)}) is less than grand total ($${totals.grandTotal.toFixed(2)})`,
      });
    }

    const changeReturned = data.paymentMethod === 'CASH'
      ? Math.max(0, Math.round((data.amountPaid - totals.grandTotal) * 100) / 100)
      : 0;

    const invoiceNumber = await generateUniqueInvoiceNumber();

    // Perform atomic transaction
    const invoice = await prisma.$transaction(async (tx) => {
      // 1. Create Invoice record
      const inv = await tx.invoice.create({
        data: {
          invoiceNumber,
          customerId: data.customerId || null,
          cashierId,
          subtotal: totals.subtotal,
          taxTotal: totals.taxTotal,
          discountTotal: totals.discountTotal,
          grandTotal: totals.grandTotal,
          paymentMethod: data.paymentMethod,
          paymentStatus: 'PAID',
          amountPaid: data.amountPaid,
          changeReturned,
          status: 'COMPLETED',
          notes: data.notes || null,
          items: {
            create: calculatedItems.map((ci) => ({
              productId: ci.productId,
              quantity: ci.quantity,
              unitPrice: ci.unitPrice,
              discountAmount: ci.discountAmount,
              taxAmount: ci.taxAmount,
              lineTotal: ci.lineTotal,
            })),
          },
        },
        include: {
          items: { include: { product: true } },
          customer: true,
          cashier: { select: { id: true, name: true, username: true } },
        },
      });

      // 2. Deduct inventory & record transaction for each product
      for (const item of calculatedItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: { currentStock: { decrement: item.quantity } },
        });

        await tx.inventoryTransaction.create({
          data: {
            productId: item.productId,
            type: 'SALE',
            quantity: -item.quantity,
            referenceNote: `Bill ${inv.invoiceNumber}`,
            userId: cashierId,
          },
        });
      }

      // 3. Update customer total purchases if customer attached
      if (data.customerId) {
        await tx.customer.update({
          where: { id: data.customerId },
          data: { totalPurchases: { increment: totals.grandTotal } },
        });
      }

      return inv;
    });

    await createAuditLog(
      cashierId,
      'CREATE_INVOICE',
      'Invoice',
      invoice.id,
      `Completed bill ${invoice.invoiceNumber} for $${invoice.grandTotal} (${invoice.paymentMethod})`,
      req.ip
    );

    return res.status(201).json(invoice);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Invoice Creation Error:', error);
    return res.status(500).json({ error: error.message || 'Failed to process invoice' });
  }
}

export async function getInvoices(req: AuthRequest, res: Response) {
  try {
    const { search, cashierId, customerId, status, startDate, endDate } = req.query;

    const where: any = {};
    if (search) {
      const q = String(search).trim();
      where.OR = [
        { invoiceNumber: { contains: q } },
        { customer: { name: { contains: q } } },
        { customer: { phone: { contains: q } } },
      ];
    }

    if (cashierId) where.cashierId = String(cashierId);
    if (customerId) where.customerId = String(customerId);
    if (status) where.status = String(status);

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(String(startDate));
      if (endDate) where.createdAt.lte = new Date(String(endDate));
    }

    const invoices = await prisma.invoice.findMany({
      where,
      include: {
        customer: true,
        cashier: { select: { id: true, name: true, username: true } },
        items: { include: { product: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return res.json(invoices);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch invoices' });
  }
}

export async function getInvoiceById(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;

    const invoice = await prisma.invoice.findFirst({
      where: {
        OR: [{ id }, { invoiceNumber: id }],
      },
      include: {
        customer: true,
        cashier: { select: { id: true, name: true, username: true } },
        items: { include: { product: true } },
        returns: { include: { items: { include: { product: true } } } },
      },
    });

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    return res.json(invoice);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch invoice details' });
  }
}

export async function downloadInvoicePDF(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;

    const invoice = await prisma.invoice.findFirst({
      where: { OR: [{ id }, { invoiceNumber: id }] },
      include: {
        customer: true,
        cashier: { select: { name: true } },
        items: { include: { product: true } },
      },
    });

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    const storeSettings = (await prisma.storeSettings.findFirst()) || {
      storeName: 'Apex Retail Supermarket',
      storeAddress: '123 Commerce Ave, NY',
      storePhone: '+1 555-019-2834',
      storeEmail: 'contact@apexretail.com',
      currencySymbol: '$',
      taxRegistrationNo: 'TAX-998877665',
    };

    const pdfData = {
      invoiceNumber: invoice.invoiceNumber,
      createdAt: invoice.createdAt,
      cashierName: invoice.cashier.name,
      customerName: invoice.customer?.name,
      customerPhone: invoice.customer?.phone,
      storeSettings,
      items: invoice.items.map((i) => ({
        productName: i.product.name,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        discountAmount: i.discountAmount,
        taxAmount: i.taxAmount,
        lineTotal: i.lineTotal,
      })),
      subtotal: invoice.subtotal,
      taxTotal: invoice.taxTotal,
      discountTotal: invoice.discountTotal,
      grandTotal: invoice.grandTotal,
      paymentMethod: invoice.paymentMethod,
      amountPaid: invoice.amountPaid,
      changeReturned: invoice.changeReturned,
      notes: invoice.notes,
    };

    generateInvoicePDF(pdfData, res);
  } catch (error) {
    console.error('PDF generation error:', error);
    return res.status(500).json({ error: 'Failed to generate invoice PDF' });
  }
}
