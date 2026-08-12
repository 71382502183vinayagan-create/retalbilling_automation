/**
 * Converts a floating point or decimal dollar amount to integer cents.
 * e.g., 10.99 -> 1099
 */
export function toCents(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100);
}

/**
 * Converts integer cents back to formatted dollar float rounded to 2 decimal places.
 * e.g., 1099 -> 10.99
 */
export function toDollars(cents: number): number {
  return Number((cents / 100).toFixed(2));
}

/**
 * Line item totals calculation:
 * - Line Base = qty * price
 * - Item Discount = Line Base * (discountPercentage / 100) or fixed discountAmount
 * - Line Subtotal = Line Base - Item Discount
 * - Line Tax = Line Subtotal * (taxPercentage / 100)
 * - Line Total = Line Subtotal + Line Tax
 */
export interface LineItemCalculationInput {
  quantity: number;
  unitPrice: number; // in dollars
  discountPercentage?: number;
  fixedDiscount?: number;
  taxPercentage?: number;
}

export interface LineItemCalculationResult {
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  subtotal: number;
  taxAmount: number;
  lineTotal: number;
}

export function calculateLineItem(input: LineItemCalculationInput): LineItemCalculationResult {
  const qty = Math.max(1, input.quantity);
  const unitPriceCents = toCents(input.unitPrice);
  const lineBaseCents = qty * unitPriceCents;

  let discountCents = 0;
  if (input.fixedDiscount && input.fixedDiscount > 0) {
    discountCents = Math.min(lineBaseCents, toCents(input.fixedDiscount));
  } else if (input.discountPercentage && input.discountPercentage > 0) {
    discountCents = Math.round(lineBaseCents * (input.discountPercentage / 100));
  }

  const subtotalCents = lineBaseCents - discountCents;

  let taxCents = 0;
  if (input.taxPercentage && input.taxPercentage > 0) {
    taxCents = Math.round(subtotalCents * (input.taxPercentage / 100));
  }

  const lineTotalCents = subtotalCents + taxCents;

  return {
    quantity: qty,
    unitPrice: toDollars(unitPriceCents),
    discountAmount: toDollars(discountCents),
    subtotal: toDollars(subtotalCents),
    taxAmount: toDollars(taxCents),
    lineTotal: toDollars(lineTotalCents),
  };
}

/**
 * Invoice Grand Total calculation from array of items & bill-level discount:
 */
export function calculateInvoiceTotals(
  items: LineItemCalculationResult[],
  billDiscountDollar: number = 0
) {
  let subtotalCents = 0;
  let taxTotalCents = 0;
  let itemDiscountTotalCents = 0;

  for (const item of items) {
    subtotalCents += toCents(item.subtotal);
    taxTotalCents += toCents(item.taxAmount);
    itemDiscountTotalCents += toCents(item.discountAmount);
  }

  const billDiscountCents = Math.min(subtotalCents, toCents(billDiscountDollar));
  const totalDiscountCents = itemDiscountTotalCents + billDiscountCents;
  const netSubtotalCents = Math.max(0, subtotalCents - billDiscountCents);

  const grandTotalCents = netSubtotalCents + taxTotalCents;

  return {
    subtotal: toDollars(subtotalCents),
    taxTotal: toDollars(taxTotalCents),
    discountTotal: toDollars(totalDiscountCents),
    grandTotal: toDollars(grandTotalCents),
  };
}
