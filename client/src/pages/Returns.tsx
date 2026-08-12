import React, { useState, useEffect } from 'react';
import api from '../services/api.js';
import { Invoice, Return } from '../types.js';
import { useAuth } from '../context/AuthContext.js';
import { RotateCcw, Search, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';

export const Returns: React.FC = () => {
  const { settings } = useAuth();
  const sym = settings?.currencySymbol || '$';

  const [invoiceQuery, setInvoiceQuery] = useState('');
  const [targetInvoice, setTargetInvoice] = useState<Invoice | null>(null);
  const [returnsHistory, setReturnsHistory] = useState<Return[]>([]);

  const [returnItems, setReturnItems] = useState<{ [productId: string]: { quantity: number; isDamaged: boolean } }>({});
  const [reason, setReason] = useState('Customer Return');

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchReturnsHistory();
  }, []);

  const fetchReturnsHistory = async () => {
    try {
      const res = await api.get('/returns');
      setReturnsHistory(res.data);
    } catch (e) {}
  };

  const handleSearchInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceQuery.trim()) return;
    setErrorMsg('');
    setSuccessMsg('');
    setTargetInvoice(null);
    setReturnItems({});

    try {
      const res = await api.get(`/invoices/${invoiceQuery.trim()}`);
      setTargetInvoice(res.data);

      // Initialize return quantities map
      const initialMap: any = {};
      for (const item of res.data.items) {
        initialMap[item.productId] = { quantity: 0, isDamaged: false };
      }
      setReturnItems(initialMap);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || 'Invoice not found');
    }
  };

  const handleItemReturnChange = (productId: string, quantity: number, isDamaged: boolean) => {
    setReturnItems((prev) => ({
      ...prev,
      [productId]: { quantity: Math.max(0, quantity), isDamaged },
    }));
  };

  // Calculate Total Refund Amount
  let calculatedRefund = 0;
  if (targetInvoice) {
    for (const item of targetInvoice.items) {
      const returnState = returnItems[item.productId];
      if (returnState && returnState.quantity > 0) {
        const unitRefundPrice = item.lineTotal / item.quantity;
        calculatedRefund += unitRefundPrice * returnState.quantity;
      }
    }
  }

  const handleProcessReturn = async () => {
    if (!targetInvoice) return;

    const itemsToReturn = Object.entries(returnItems)
      .filter(([_, val]) => val.quantity > 0)
      .map(([productId, val]) => ({
        productId,
        quantity: val.quantity,
        isDamaged: val.isDamaged,
      }));

    if (itemsToReturn.length === 0) {
      setErrorMsg('Please select at least one item and quantity to return');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const res = await api.post('/returns', {
        invoiceId: targetInvoice.id,
        reason,
        items: itemsToReturn,
      });

      setSuccessMsg(`Return processed successfully! Refund ID: ${res.data.returnNumber}`);
      setTargetInvoice(null);
      setInvoiceQuery('');
      setReturnItems({});
      fetchReturnsHistory();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || 'Failed to process return');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-6">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2.5">
            <RotateCcw className="w-6 h-6 text-cyan-400" /> Sales Returns & Refunds Module
          </h2>
          <p className="text-xs text-slate-400 mt-1">Search invoice, select returned line items, specify damaged stock condition, and issue refund</p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/60 text-rose-300 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-800/60 text-emerald-300 text-xs flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Invoice Search Box */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6">
        <h3 className="text-sm font-bold text-slate-200 mb-3">Step 1: Lookup Invoice by Invoice Number</h3>
        <form onSubmit={handleSearchInvoice} className="flex gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={invoiceQuery}
              onChange={(e) => setInvoiceQuery(e.target.value)}
              placeholder="Enter Invoice Number (e.g. INV-20260812-0001)..."
              className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-100 font-mono placeholder-slate-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-xs transition-all shadow-lg shadow-cyan-500/20"
          >
            Find Invoice
          </button>
        </form>
      </div>

      {/* Return Line Items Selector */}
      {targetInvoice && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-100">Step 2: Select Items & Return Quantity</h3>
              <p className="text-xs text-slate-400">Invoice: {targetInvoice.invoiceNumber} • Date: {new Date(targetInvoice.createdAt).toLocaleString()}</p>
            </div>
            <div className="text-right font-mono">
              <span className="text-xs text-slate-400 block">Original Paid Total</span>
              <span className="text-base font-bold text-cyan-400">{sym}{targetInvoice.grandTotal.toFixed(2)}</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Item Name</th>
                  <th className="py-3 px-4">Purchased Qty</th>
                  <th className="py-3 px-4">Unit Price</th>
                  <th className="py-3 px-4">Return Qty</th>
                  <th className="py-3 px-4">Damaged Condition?</th>
                  <th className="py-3 px-4 text-right">Line Refund</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {targetInvoice.items.map((item) => {
                  const state = returnItems[item.productId] || { quantity: 0, isDamaged: false };
                  const unitRefundPrice = item.lineTotal / item.quantity;
                  const itemRefund = unitRefundPrice * state.quantity;

                  return (
                    <tr key={item.id} className="hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-sans font-semibold text-slate-200">
                        {item.product?.name}
                      </td>
                      <td className="py-3 px-4">{item.quantity}</td>
                      <td className="py-3 px-4">{sym}{item.unitPrice.toFixed(2)}</td>

                      <td className="py-3 px-4">
                        <input
                          type="number"
                          min="0"
                          max={item.quantity}
                          value={state.quantity}
                          onChange={(e) =>
                            handleItemReturnChange(
                              item.productId,
                              parseInt(e.target.value) || 0,
                              state.isDamaged
                            )
                          }
                          className="w-20 bg-slate-950 border border-slate-800 rounded-lg py-1 px-2 text-center text-cyan-400 font-bold focus:outline-none"
                        />
                      </td>

                      <td className="py-3 px-4 font-sans">
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={state.isDamaged}
                            onChange={(e) =>
                              handleItemReturnChange(
                                item.productId,
                                state.quantity,
                                e.target.checked
                              )
                            }
                            className="rounded bg-slate-950 border-slate-800 text-rose-500 focus:ring-rose-500"
                          />
                          <span className={state.isDamaged ? 'text-rose-400 font-semibold' : 'text-slate-400'}>
                            {state.isDamaged ? 'Damaged (No Restock)' : 'Good (Auto Restock)'}
                          </span>
                        </label>
                      </td>

                      <td className="py-3 px-4 text-right font-bold text-emerald-400">
                        {sym}{itemRefund.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-center space-x-3 w-full sm:w-auto">
              <label className="text-xs text-slate-400 font-medium">Return Reason:</label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl py-1.5 px-3 text-xs text-slate-200 focus:outline-none"
              />
            </div>

            <div className="flex items-center space-x-4">
              <div className="text-right font-mono">
                <span className="text-xs text-slate-400 block">Total Refund Payable</span>
                <span className="text-2xl font-black text-emerald-400">{sym}{calculatedRefund.toFixed(2)}</span>
              </div>

              <button
                onClick={handleProcessReturn}
                disabled={loading || calculatedRefund <= 0}
                className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 disabled:opacity-40 text-slate-950 font-bold px-6 py-3 rounded-xl text-sm transition-all shadow-lg shadow-emerald-500/20"
              >
                {loading ? 'Processing Refund...' : 'Confirm & Issue Refund'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Return History Log */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
          <RefreshCw className="w-5 h-5 text-cyan-400" /> Returns & Refund Audit Log
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Return #</th>
                <th className="py-3 px-4">Original Invoice #</th>
                <th className="py-3 px-4">Date / Time</th>
                <th className="py-3 px-4">Processed By</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4 text-right">Total Refund</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {returnsHistory.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-500 font-sans">
                    No returns processed yet.
                  </td>
                </tr>
              ) : (
                returnsHistory.map((ret) => (
                  <tr key={ret.id} className="hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-bold text-cyan-400">{ret.returnNumber}</td>
                    <td className="py-3 px-4 text-slate-300">{ret.invoice?.invoiceNumber}</td>
                    <td className="py-3 px-4 text-slate-400 text-[11px]">{new Date(ret.createdAt).toLocaleString()}</td>
                    <td className="py-3 px-4 font-sans text-slate-300">{ret.cashier?.name}</td>
                    <td className="py-3 px-4 font-sans text-slate-400">{ret.reason || '-'}</td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-400">{sym}{ret.totalRefundAmount.toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
