import React, { useState, useEffect } from 'react';
import api from '../services/api.js';
import { Invoice } from '../types.js';
import { useAuth } from '../context/AuthContext.js';
import { ReceiptModal } from '../components/ReceiptModal.js';
import { Modal } from '../components/Modal.js';
import { FileText, Search, Printer, Download, Eye } from 'lucide-react';

export const Invoices: React.FC = () => {
  const { settings } = useAuth();
  const sym = settings?.currencySymbol || '$';

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [search, setSearch] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      const res = await api.get('/invoices');
      setInvoices(res.data);
    } catch (e) {}
  };

  const filteredInvoices = invoices.filter((inv) => {
    const q = search.toLowerCase();
    return (
      !q ||
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.customer?.name.toLowerCase().includes(q) ||
      inv.customer?.phone.includes(q) ||
      inv.cashier?.name.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-6">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2.5">
            <FileText className="w-6 h-6 text-cyan-400" /> Billing History & Invoices
          </h2>
          <p className="text-xs text-slate-400 mt-1">View completed store transactions, reprint receipts, and download PDF invoices</p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice # or customer..."
            className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl py-2.5 pl-10 pr-4 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Date / Time</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Cashier</th>
                <th className="py-3 px-4">Payment Method</th>
                <th className="py-3 px-4">Grand Total</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-500 font-sans">
                    No invoices found.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-bold text-cyan-400">{inv.invoiceNumber}</td>
                    <td className="py-3 px-4 text-slate-400 text-[11px]">
                      {new Date(inv.createdAt).toLocaleString()}
                    </td>

                    <td className="py-3 px-4 font-sans text-slate-200">
                      {inv.customer ? `${inv.customer.name} (${inv.customer.phone})` : 'Walk-in Customer'}
                    </td>

                    <td className="py-3 px-4 font-sans text-slate-300">
                      {inv.cashier?.name || 'Cashier'}
                    </td>

                    <td className="py-3 px-4">
                      <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-[10px] text-slate-300">
                        {inv.paymentMethod}
                      </span>
                    </td>

                    <td className="py-3 px-4 font-bold text-slate-100 text-sm">
                      {sym}{inv.grandTotal.toFixed(2)}
                    </td>

                    <td className="py-3 px-4 font-sans">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        inv.status === 'COMPLETED' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/50' :
                        inv.status === 'PARTIALLY_RETURNED' ? 'bg-amber-950 text-amber-400 border border-amber-800/50' :
                        'bg-rose-950 text-rose-400 border border-rose-800/50'
                      }`}>
                        {inv.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right font-sans">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => {
                            setSelectedInvoice(inv);
                            setIsDetailModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedInvoice(inv);
                            setIsReceiptModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400 transition-colors"
                          title="Print Receipt"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <a
                          href={`/api/invoices/${inv.id}/pdf`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 transition-colors"
                          title="Download PDF"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoice Details Modal */}
      <Modal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title={`Invoice Details: ${selectedInvoice?.invoiceNumber}`}
        maxWidth="max-w-2xl"
      >
        {selectedInvoice && (
          <div className="space-y-4 text-xs font-mono">
            <div className="grid grid-cols-2 gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800 text-slate-300">
              <div><span className="text-slate-500">Date:</span> {new Date(selectedInvoice.createdAt).toLocaleString()}</div>
              <div><span className="text-slate-500">Cashier:</span> {selectedInvoice.cashier?.name}</div>
              <div><span className="text-slate-500">Customer:</span> {selectedInvoice.customer?.name || 'Walk-in'}</div>
              <div><span className="text-slate-500">Payment:</span> {selectedInvoice.paymentMethod}</div>
            </div>

            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                  <th className="py-2">Product</th>
                  <th className="py-2 text-center">Qty</th>
                  <th className="py-2 text-right">Unit Price</th>
                  <th className="py-2 text-right">Tax</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {selectedInvoice.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2 text-slate-200 font-sans">{item.product?.name}</td>
                    <td className="py-2 text-center">{item.quantity}</td>
                    <td className="py-2 text-right">{sym}{item.unitPrice.toFixed(2)}</td>
                    <td className="py-2 text-right">{sym}{item.taxAmount.toFixed(2)}</td>
                    <td className="py-2 text-right font-bold text-slate-100">{sym}{item.lineTotal.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="border-t border-slate-800 pt-3 space-y-1 text-right">
              <div>Subtotal: {sym}{selectedInvoice.subtotal.toFixed(2)}</div>
              {selectedInvoice.discountTotal > 0 && <div className="text-emerald-400">Discount: -{sym}{selectedInvoice.discountTotal.toFixed(2)}</div>}
              <div>Tax Total: {sym}{selectedInvoice.taxTotal.toFixed(2)}</div>
              <div className="text-sm font-bold text-cyan-400 pt-1">Grand Total: {sym}{selectedInvoice.grandTotal.toFixed(2)}</div>
            </div>
          </div>
        )}
      </Modal>

      {/* Receipt Modal */}
      {isReceiptModalOpen && (
        <ReceiptModal
          invoice={selectedInvoice}
          onClose={() => {
            setIsReceiptModalOpen(false);
            setSelectedInvoice(null);
          }}
        />
      )}
    </div>
  );
};
