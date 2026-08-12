import { describe, it, expect } from 'vitest';
import { calculateLineItem, calculateInvoiceTotals, toCents, toDollars } from '../src/utils/money.js';

describe('Financial Money Math & Line Item Calculations', () => {
  it('should accurately convert between dollars and integer cents without floating point errors', () => {
    expect(toCents(10.99)).toBe(1099);
    expect(toCents(0.05)).toBe(5);
    expect(toDollars(1099)).toBe(10.99);
    expect(toDollars(5)).toBe(0.05);
  });

  it('should calculate line item subtotal, tax, and discount correctly', () => {
    const item = calculateLineItem({
      quantity: 2,
      unitPrice: 9.99,
      discountPercentage: 10,
      taxPercentage: 8.5,
    });

    // 2 * 9.99 = 19.98 (1998 cents)
    // 10% discount of 19.98 = 2.00 (200 cents rounded)
    // Subtotal = 17.98 (1798 cents)
    // 8.5% tax on 17.98 = 1.53 (153 cents rounded)
    // Total = 19.51
    expect(item.quantity).toBe(2);
    expect(item.unitPrice).toBe(9.99);
    expect(item.discountAmount).toBe(2.00);
    expect(item.subtotal).toBe(17.98);
    expect(item.taxAmount).toBe(1.53);
    expect(item.lineTotal).toBe(19.51);
  });

  it('should calculate grand totals for multiple items with bill level discount', () => {
    const item1 = calculateLineItem({ quantity: 1, unitPrice: 20.00, discountPercentage: 0, taxPercentage: 10 });
    const item2 = calculateLineItem({ quantity: 2, unitPrice: 15.00, discountPercentage: 0, taxPercentage: 5 });

    const totals = calculateInvoiceTotals([item1, item2], 5.00); // $5 bill discount

    // Item 1: Subtotal $20.00, Tax $2.00
    // Item 2: Subtotal $30.00, Tax $1.50
    // Gross Subtotal = $50.00
    // Net Subtotal after $5 bill discount = $45.00
    // Total Tax = $3.50
    // Grand Total = $48.50
    expect(totals.subtotal).toBe(50.00);
    expect(totals.taxTotal).toBe(3.50);
    expect(totals.discountTotal).toBe(5.00);
    expect(totals.grandTotal).toBe(48.50);
  });
});
