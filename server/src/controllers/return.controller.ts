import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma.js';
import { AuthRequest } from '../middleware/auth.js';
import { createAuditLog } from '../middleware/audit.js';

const returnItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive(),
  isDamaged: z.boolean().default(false),
});

const createReturnSchema = z.object({
  invoiceId: z.string().min(1),
  reason: z.string().optional(),
  items: z.array(returnItemSchema).min(1, 'At least one item must be returned'),
});

async function generateUniqueReturnNumber(): Promise<string> {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `RET-${dateStr}-`;

  const lastReturn = await prisma.return.findFirst({
    where: { returnNumber: { startsWith: prefix } },
    orderBy: { returnNumber: 'desc' },
  });

  let nextSeq = 1;
  if (lastReturn) {
    const parts = lastReturn.returnNumber.split('-');
    const lastSeq = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastSeq)) nextSeq = lastSeq + 1;
  }

  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}

export async function processReturn(req: AuthRequest, res: Response) {
  try {
    const data = createReturnSchema.parse(req.body);
    const cashierId = req.user?.id;
    if (!cashierId) return res.status(401).json({ error: 'Cashier ID missing' });

    const invoice = await prisma.invoice.findUnique({
      where: { id: data.invoiceId },
      include: {
        items: true,
        returns: { include: { items: true } },
      },
    });

    if (!invoice) {
      return res.status(404).json({ error: 'Original invoice not found' });
    }

    if (invoice.status === 'CANCELLED') {
      return res.status(400).json({ error: 'Cannot process return on a cancelled invoice' });
    }

    // Track previously returned quantity per product
    const previouslyReturnedMap = new Map<string, number>();
    for (const ret of invoice.returns) {
      for (const item of ret.items) {
        const curr = previouslyReturnedMap.get(item.productId) || 0;
        previouslyReturnedMap.set(item.productId, curr + item.quantity);
      }
    }

    const invoiceItemMap = new Map(invoice.items.map((i) => [i.productId, i]));

    let totalRefundAmount = 0;
    const returnItemsToCreate: any[] = [];

    for (const returnReq of data.items) {
      const origItem = invoiceItemMap.get(returnReq.productId);
      if (!origItem) {
        return res.status(400).json({ error: `Product ${returnReq.productId} was not part of this invoice` });
      }

      const prevReturned = previouslyReturnedMap.get(returnReq.productId) || 0;
      const maxReturnable = origItem.quantity - prevReturned;

      if (returnReq.quantity > maxReturnable) {
        return res.status(400).json({
          error: `Return quantity (${returnReq.quantity}) exceeds max returnable quantity (${maxReturnable}) for product ID ${returnReq.productId}`,
        });
      }

      const unitRefundPrice = origItem.lineTotal / origItem.quantity;
      const itemRefund = Math.round(unitRefundPrice * returnReq.quantity * 100) / 100;
      totalRefundAmount += itemRefund;

      returnItemsToCreate.push({
        productId: returnReq.productId,
        quantity: returnReq.quantity,
        unitPrice: origItem.unitPrice,
        isDamaged: returnReq.isDamaged,
        refundAmount: itemRefund,
      });
    }

    totalRefundAmount = Math.round(totalRefundAmount * 100) / 100;
    const returnNumber = await generateUniqueReturnNumber();

    const returnRecord = await prisma.$transaction(async (tx) => {
      // 1. Create Return record & items
      const ret = await tx.return.create({
        data: {
          invoiceId: invoice.id,
          returnNumber,
          cashierId,
          totalRefundAmount,
          reason: data.reason || null,
          items: {
            create: returnItemsToCreate,
          },
        },
        include: {
          items: { include: { product: true } },
          invoice: true,
          cashier: { select: { name: true } },
        },
      });

      // 2. Restock products into inventory (unless marked damaged) & record inventory transaction
      for (const item of returnItemsToCreate) {
        if (!item.isDamaged) {
          await tx.product.update({
            where: { id: item.productId },
            data: { currentStock: { increment: item.quantity } },
          });

          await tx.inventoryTransaction.create({
            data: {
              productId: item.productId,
              type: 'RETURN',
              quantity: item.quantity,
              referenceNote: `Restock from Return ${returnNumber}`,
              userId: cashierId,
            },
          });
        } else {
          await tx.inventoryTransaction.create({
            data: {
              productId: item.productId,
              type: 'DAMAGED',
              quantity: item.quantity,
              referenceNote: `Damaged Return ${returnNumber} (No Restock)`,
              userId: cashierId,
            },
          });
        }
      }

      // 3. Update Invoice status
      // Calculate total returned items count vs total original invoice items count
      let allReturned = true;
      for (const origItem of invoice.items) {
        const prevReturned = previouslyReturnedMap.get(origItem.productId) || 0;
        const currentReq = returnItemsToCreate.find((i) => i.productId === origItem.productId);
        const currentQty = currentReq ? currentReq.quantity : 0;
        if (prevReturned + currentQty < origItem.quantity) {
          allReturned = false;
        }
      }

      const newInvoiceStatus = allReturned ? 'RETURNED' : 'PARTIALLY_RETURNED';
      await tx.invoice.update({
        where: { id: invoice.id },
        data: { status: newInvoiceStatus },
      });

      return ret;
    });

    await createAuditLog(
      cashierId,
      'PROCESS_RETURN',
      'Return',
      returnRecord.id,
      `Processed return ${returnRecord.returnNumber} for Invoice ${invoice.invoiceNumber}. Refund: $${totalRefundAmount}`,
      req.ip
    );

    return res.status(201).json(returnRecord);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Process Return Error:', error);
    return res.status(500).json({ error: error.message || 'Failed to process return' });
  }
}

export async function getReturns(req: AuthRequest, res: Response) {
  try {
    const returns = await prisma.return.findMany({
      include: {
        invoice: { select: { invoiceNumber: true, grandTotal: true } },
        cashier: { select: { name: true, username: true } },
        items: { include: { product: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json(returns);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch returns history' });
  }
}
