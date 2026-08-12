import PDFDocument from 'pdfkit';
import { Response } from 'express';

export interface PDFInvoiceData {
  invoiceNumber: string;
  createdAt: Date | string;
  cashierName: string;
  customerName?: string | null;
  customerPhone?: string | null;
  storeSettings: {
    storeName: string;
    storeAddress: string;
    storePhone: string;
    storeEmail: string;
    currencySymbol: string;
    taxRegistrationNo: string;
  };
  items: Array<{
    productName: string;
    quantity: number;
    unitPrice: number;
    discountAmount: number;
    taxAmount: number;
    lineTotal: number;
  }>;
  subtotal: number;
  taxTotal: number;
  discountTotal: number;
  grandTotal: number;
  paymentMethod: string;
  amountPaid: number;
  changeReturned: number;
  notes?: string | null;
}

export function generateInvoicePDF(data: PDFInvoiceData, res: Response) {
  const doc = new PDFDocument({ margin: 30, size: 'A4' });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${data.invoiceNumber}.pdf"`);

  doc.pipe(res);

  const sym = data.storeSettings.currencySymbol || '$';

  // --- HEADER ---
  doc.fontSize(20).text(data.storeSettings.storeName, { align: 'center' });
  doc.fontSize(9).text(data.storeSettings.storeAddress, { align: 'center' });
  doc.text(`Phone: ${data.storeSettings.storePhone} | Email: ${data.storeSettings.storeEmail}`, { align: 'center' });
  doc.text(`Tax Reg No: ${data.storeSettings.taxRegistrationNo}`, { align: 'center' });
  doc.moveDown();

  doc.moveTo(30, doc.y).lineTo(565, doc.y).stroke('#cccccc');
  doc.moveDown(0.5);

  // --- INVOICE INFO ---
  const startY = doc.y;
  doc.fontSize(10).font('Helvetica-Bold').text(`INVOICE #: ${data.invoiceNumber}`, 30, startY);
  doc.font('Helvetica').text(`Date: ${new Date(data.createdAt).toLocaleString()}`, 30, startY + 14);
  doc.text(`Cashier: ${data.cashierName}`, 30, startY + 28);

  if (data.customerName) {
    doc.font('Helvetica-Bold').text(`Customer: ${data.customerName}`, 350, startY);
    if (data.customerPhone) {
      doc.font('Helvetica').text(`Phone: ${data.customerPhone}`, 350, startY + 14);
    }
  }

  doc.moveDown(3);

  // --- ITEMS TABLE HEADER ---
  const tableTop = doc.y + 10;
  doc.rect(30, tableTop, 535, 20).fill('#f3f4f6');
  doc.fill('#111827').font('Helvetica-Bold').fontSize(9);
  doc.text('Item Description', 35, tableTop + 5, { width: 220 });
  doc.text('Qty', 260, tableTop + 5, { width: 40, align: 'right' });
  doc.text('Unit Price', 310, tableTop + 5, { width: 70, align: 'right' });
  doc.text('Tax', 390, tableTop + 5, { width: 60, align: 'right' });
  doc.text('Total', 460, tableTop + 5, { width: 95, align: 'right' });

  let y = tableTop + 25;
  doc.font('Helvetica').fontSize(9);

  for (const item of data.items) {
    if (y > 750) {
      doc.addPage();
      y = 40;
    }

    doc.text(item.productName, 35, y, { width: 220 });
    doc.text(String(item.quantity), 260, y, { width: 40, align: 'right' });
    doc.text(`${sym}${item.unitPrice.toFixed(2)}`, 310, y, { width: 70, align: 'right' });
    doc.text(`${sym}${item.taxAmount.toFixed(2)}`, 390, y, { width: 60, align: 'right' });
    doc.text(`${sym}${item.lineTotal.toFixed(2)}`, 460, y, { width: 95, align: 'right' });
    y += 18;
  }

  doc.moveTo(30, y).lineTo(565, y).stroke('#e5e7eb');
  y += 10;

  // --- TOTALS ---
  const totalsX = 350;
  doc.font('Helvetica').fontSize(9);
  doc.text('Subtotal:', totalsX, y, { width: 100, align: 'left' });
  doc.text(`${sym}${data.subtotal.toFixed(2)}`, totalsX + 100, y, { width: 115, align: 'right' });
  y += 14;

  if (data.discountTotal > 0) {
    doc.text('Total Discount:', totalsX, y, { width: 100, align: 'left' });
    doc.text(`-${sym}${data.discountTotal.toFixed(2)}`, totalsX + 100, y, { width: 115, align: 'right' });
    y += 14;
  }

  doc.text('Tax Total:', totalsX, y, { width: 100, align: 'left' });
  doc.text(`${sym}${data.taxTotal.toFixed(2)}`, totalsX + 100, y, { width: 115, align: 'right' });
  y += 18;

  doc.rect(totalsX, y, 215, 24).fill('#1e293b');
  doc.fill('#ffffff').font('Helvetica-Bold').fontSize(11);
  doc.text('Grand Total:', totalsX + 10, y + 6);
  doc.text(`${sym}${data.grandTotal.toFixed(2)}`, totalsX + 100, y + 6, { width: 105, align: 'right' });
  y += 35;

  // --- PAYMENT DETAILS ---
  doc.fill('#111827').font('Helvetica').fontSize(9);
  doc.text(`Payment Method: ${data.paymentMethod}`, 30, y);
  doc.text(`Amount Paid: ${sym}${data.amountPaid.toFixed(2)}`, 30, y + 14);
  if (data.changeReturned > 0) {
    doc.text(`Change Returned: ${sym}${data.changeReturned.toFixed(2)}`, 30, y + 28);
  }

  // --- FOOTER ---
  doc.fontSize(10).font('Helvetica-Bold').text('Thank you for shopping with us!', 30, 780, { align: 'center' });
  doc.fontSize(8).font('Helvetica').text('Please retain this receipt for returns or exchanges within 14 days.', 30, 795, { align: 'center' });

  doc.end();
}
