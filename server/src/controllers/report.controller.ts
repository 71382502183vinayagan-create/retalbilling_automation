import { Response } from 'express';
import { prisma } from '../utils/prisma.js';
import { AuthRequest } from '../middleware/auth.js';

export async function getDashboardMetrics(req: AuthRequest, res: Response) {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    // Today's Invoices
    const todayInvoices = await prisma.invoice.findMany({
      where: {
        createdAt: { gte: todayStart, lte: todayEnd },
        status: { in: ['COMPLETED', 'PARTIALLY_RETURNED'] },
      },
    });

    const todaySales = todayInvoices.reduce((sum, inv) => sum + inv.grandTotal, 0);
    const todayBillsCount = todayInvoices.length;
    const avgBillValue = todayBillsCount > 0 ? todaySales / todayBillsCount : 0;

    // Total products & low stock
    const products = await prisma.product.findMany({ where: { isDeleted: false } });
    const totalProducts = products.length;
    const lowStockCount = products.filter((p) => p.currentStock <= p.minStockThreshold).length;

    // Inventory Valuation
    const inventoryValuation = products.reduce((sum, p) => sum + p.currentStock * p.purchasePrice, 0);

    // Total Customers
    const totalCustomers = await prisma.customer.count();

    // Recent 5 sales
    const recentInvoices = await prisma.invoice.findMany({
      include: { customer: true, cashier: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    return res.json({
      todaySales: Math.round(todaySales * 100) / 100,
      todayBillsCount,
      avgBillValue: Math.round(avgBillValue * 100) / 100,
      totalProducts,
      lowStockCount,
      totalCustomers,
      inventoryValuation: Math.round(inventoryValuation * 100) / 100,
      recentInvoices,
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch dashboard metrics' });
  }
}

export async function getSalesReport(req: AuthRequest, res: Response) {
  try {
    const { startDate, endDate, groupBy } = req.query;

    const where: any = { status: { in: ['COMPLETED', 'PARTIALLY_RETURNED'] } };
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(String(startDate));
      if (endDate) where.createdAt.lte = new Date(String(endDate));
    }

    const invoices = await prisma.invoice.findMany({
      where,
      include: {
        cashier: { select: { name: true } },
        customer: { select: { name: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    // Grouping by date (Daily, Monthly)
    const salesByDateMap = new Map<string, { date: string; totalSales: number; billCount: number; taxTotal: number; discountTotal: number }>();

    for (const inv of invoices) {
      let dateKey = inv.createdAt.toISOString().slice(0, 10); // YYYY-MM-DD
      if (groupBy === 'month') {
        dateKey = inv.createdAt.toISOString().slice(0, 7); // YYYY-MM
      }

      const existing = salesByDateMap.get(dateKey) || {
        date: dateKey,
        totalSales: 0,
        billCount: 0,
        taxTotal: 0,
        discountTotal: 0,
      };

      existing.totalSales += inv.grandTotal;
      existing.billCount += 1;
      existing.taxTotal += inv.taxTotal;
      existing.discountTotal += inv.discountTotal;

      salesByDateMap.set(dateKey, existing);
    }

    const salesTrend = Array.from(salesByDateMap.values()).map((s) => ({
      ...s,
      totalSales: Math.round(s.totalSales * 100) / 100,
      taxTotal: Math.round(s.taxTotal * 100) / 100,
      discountTotal: Math.round(s.discountTotal * 100) / 100,
    }));

    return res.json({
      summary: {
        totalRevenue: Math.round(invoices.reduce((s, i) => s + i.grandTotal, 0) * 100) / 100,
        totalInvoices: invoices.length,
        totalTax: Math.round(invoices.reduce((s, i) => s + i.taxTotal, 0) * 100) / 100,
        totalDiscount: Math.round(invoices.reduce((s, i) => s + i.discountTotal, 0) * 100) / 100,
      },
      salesTrend,
      invoices,
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to generate sales report' });
  }
}

export async function getCategoryProductSalesReport(req: AuthRequest, res: Response) {
  try {
    const invoiceItems = await prisma.invoiceItem.findMany({
      include: {
        product: {
          include: { category: true, brand: true },
        },
      },
    });

    const categoryMap = new Map<string, { categoryName: string; totalRevenue: number; totalQuantity: number }>();
    const productMap = new Map<string, { productName: string; sku: string; totalRevenue: number; totalQuantity: number }>();

    for (const item of invoiceItems) {
      const catName = item.product?.category?.name || 'Uncategorized';
      const catExisting = categoryMap.get(catName) || { categoryName: catName, totalRevenue: 0, totalQuantity: 0 };
      catExisting.totalRevenue += item.lineTotal;
      catExisting.totalQuantity += item.quantity;
      categoryMap.set(catName, catExisting);

      const prodName = item.product.name;
      const prodExisting = productMap.get(prodName) || { productName: prodName, sku: item.product.sku, totalRevenue: 0, totalQuantity: 0 };
      prodExisting.totalRevenue += item.lineTotal;
      prodExisting.totalQuantity += item.quantity;
      productMap.set(prodName, prodExisting);
    }

    const categorySales = Array.from(categoryMap.values()).map((c) => ({
      ...c,
      totalRevenue: Math.round(c.totalRevenue * 100) / 100,
    }));

    const productSales = Array.from(productMap.values())
      .map((p) => ({
        ...p,
        totalRevenue: Math.round(p.totalRevenue * 100) / 100,
      }))
      .sort((a, b) => b.totalRevenue - a.totalRevenue);

    return res.json({ categorySales, productSales });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch breakdown report' });
  }
}

export async function getPaymentMethodReport(req: AuthRequest, res: Response) {
  try {
    const invoices = await prisma.invoice.findMany({
      where: { status: { in: ['COMPLETED', 'PARTIALLY_RETURNED'] } },
    });

    const paymentMap = new Map<string, { method: string; count: number; totalAmount: number }>();

    for (const inv of invoices) {
      const existing = paymentMap.get(inv.paymentMethod) || { method: inv.paymentMethod, count: 0, totalAmount: 0 };
      existing.count += 1;
      existing.totalAmount += inv.grandTotal;
      paymentMap.set(inv.paymentMethod, existing);
    }

    const paymentReport = Array.from(paymentMap.values()).map((p) => ({
      ...p,
      totalAmount: Math.round(p.totalAmount * 100) / 100,
    }));

    return res.json(paymentReport);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch payment method report' });
  }
}

export async function getAuditLogs(req: AuthRequest, res: Response) {
  try {
    const logs = await prisma.auditLog.findMany({
      include: { user: { select: { name: true, username: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return res.json(logs);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
}
