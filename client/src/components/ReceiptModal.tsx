import React from 'react';
import { Invoice } from '../types.js';
import { useAuth } from '../context/AuthContext.js';
import { Printer, Download, X, CheckCircle2 } from 'lucide-react';

interface ReceiptModalProps {
  invoice: Invoice | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ invoice, onClose }) => {
  const { settings } = useAuth();
  if (!invoice) return null;

  const sym = settings?.currencySymbol || '$';

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    window.open(`/api/invoices/${invoice.id}/pdf`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh]">
        {/* Top Notification Header */}
        <div className="bg-emerald-950/60 border-b border-emerald-800/40 p-4 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-1" />
          <h3 className="text-base font-bold text-emerald-200">Transaction Completed!</h3>
          <p className="text-xs text-emerald-400 font-mono">Invoice #{invoice.invoiceNumber}</p>
        </div>

        {/* Thermal Receipt Content Container */}
        <div className="p-6 overflow-y-auto flex-1 bg-white text-slate-900 font-mono text-xs shadow-inner" id="printable-receipt">
          {/* Store Header */}
          <div className="text-center pb-3 border-b border-dashed border-slate-300">
            <h2 className="font-bold text-base uppercase text-slate-950">{settings?.storeName || 'Apex Retail Store'}</h2>
            <p className="text-[11px] text-slate-600">{settings?.storeAddress}</p>
            <p className="text-[11px] text-slate-600">Tel: {settings?.storePhone}</p>
            <p className="text-[11px] text-slate-600">Tax Reg: {settings?.taxRegistrationNo}</p>
          </div>

          {/* Invoice Meta */}
          <div className="py-2.5 border-b border-dashed border-slate-300 space-y-0.5 text-[11px]">
            <p><span className="font-bold">Invoice #:</span> {invoice.invoiceNumber}</p>
            <p><span className="font-bold">Date:</span> {new Date(invoice.createdAt).toLocaleString()}</p>
            <p><span className="font-bold">Cashier:</span> {invoice.cashier?.name || 'Cashier'}</p>
            {invoice.customer && (
              <p><span className="font-bold">Customer:</span> {invoice.customer.name} ({invoice.customer.phone})</p>
            )}
          </div>

          {/* Items Table */}
          <table className="w-full text-left my-3 border-collapse">
            <thead>
              <tr className="border-b border-slate-400 text-[10px] uppercase font-bold">
                <th className="py-1">Item</th>
                <th className="py-1 text-center">Qty</th>
                <th className="py-1 text-right">Price</th>
                <th className="py-1 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {invoice.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-1 max-w-[120px] truncate">{item.product?.name}</td>
                  <td className="py-1 text-center">{item.quantity}</td>
                  <td className="py-1 text-right">{sym}{item.unitPrice.toFixed(2)}</td>
                  <td className="py-1 text-right font-bold">{sym}{item.lineTotal.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Financial Totals */}
          <div className="border-t border-dashed border-slate-400 pt-2 space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>{sym}{invoice.subtotal.toFixed(2)}</span>
            </div>
            {invoice.discountTotal > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Total Discount:</span>
                <span>-{sym}{invoice.discountTotal.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Tax Total:</span>
              <span>{sym}{invoice.taxTotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-sm border-t border-b border-slate-900 py-1.5 mt-1">
              <span>GRAND TOTAL:</span>
              <span>{sym}{invoice.grandTotal.toFixed(2)}</span>
            </div>
          </div>

          {/* Payment Info */}
          <div className="pt-2 text-[11px] space-y-0.5 border-b border-dashed border-slate-300 pb-2">
            <div className="flex justify-between">
              <span>Payment Method:</span>
              <span className="font-bold">{invoice.paymentMethod}</span>
            </div>
            <div className="flex justify-between">
              <span>Amount Paid:</span>
              <span>{sym}{invoice.amountPaid.toFixed(2)}</span>
            </div>
            {invoice.changeReturned > 0 && (
              <div className="flex justify-between font-semibold text-slate-800">
                <span>Change Returned:</span>
                <span>{sym}{invoice.changeReturned.toFixed(2)}</span>
              </div>
            )}
          </div>

          {/* Footer Thank You */}
          <div className="text-center pt-3 text-[10px] text-slate-600">
            <p className="font-bold text-slate-800">Thank you for your business!</p>
            <p>Please retain receipt for 14-day returns.</p>
          </div>
        </div>

        {/* Action Buttons Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900 flex space-x-3">
          <button
            onClick={handlePrint}
            className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 py-2.5 rounded-xl font-medium text-sm transition-colors flex items-center justify-center space-x-2 border border-slate-700"
          >
            <Printer className="w-4 h-4 text-cyan-400" />
            <span>Print Receipt</span>
          </button>
          <button
            onClick={handleDownloadPDF}
            className="flex-1 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white py-2.5 rounded-xl font-medium text-sm transition-all flex items-center justify-center space-x-2 shadow-lg shadow-cyan-600/20"
          >
            <Download className="w-4 h-4" />
            <span>PDF Invoice</span>
          </button>
          <button
            onClick={onClose}
            className="px-3 bg-slate-800 hover:bg-slate-700 text-slate-400 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
