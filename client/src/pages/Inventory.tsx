import React, { useState, useEffect } from 'react';
import api from '../services/api.js';
import { InventoryTransaction, Product } from '../types.js';
import { useAuth } from '../context/AuthContext.js';
import { Modal } from '../components/Modal.js';
import {
  Boxes,
  ArrowUpRight,
  ArrowDownLeft,
  AlertTriangle,
  Clock,
  PlusCircle,
  TrendingUp,
} from 'lucide-react';

export const Inventory: React.FC = () => {
  const { settings, isAdmin } = useAuth();
  const sym = settings?.currencySymbol || '$';

  const [overview, setOverview] = useState<{
    totalProducts: number;
    totalStockCount: number;
    inventoryValuation: number;
    lowStockCount: number;
    products: Product[];
  }>({
    totalProducts: 0,
    totalStockCount: 0,
    inventoryValuation: 0,
    lowStockCount: 0,
    products: [],
  });

  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  // Adjustment Modal
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [adjustForm, setAdjustForm] = useState({
    productId: '',
    type: 'STOCK_IN' as 'STOCK_IN' | 'STOCK_OUT' | 'ADJUSTMENT' | 'DAMAGED',
    quantity: 1,
    referenceNote: '',
  });
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetchInventory();
    fetchTransactions();
  }, []);

  const fetchInventory = async () => {
    setLoading(true);
    try {
      const res = await api.get('/inventory');
      setOverview(res.data);
    } catch (e) {
    } finally {
      setLoading(false);
    }
  };

  const fetchTransactions = async () => {
    try {
      const res = await api.get('/inventory/transactions');
      setTransactions(res.data);
    } catch (e) {}
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      await api.post('/inventory/adjust', adjustForm);
      setIsAdjustModalOpen(false);
      fetchInventory();
      fetchTransactions();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || 'Failed to adjust stock');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-6">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2.5">
            <Boxes className="w-6 h-6 text-cyan-400" /> Inventory Control & Stock Reconciliation
          </h2>
          <p className="text-xs text-slate-400 mt-1">Real-time stock tracking, stock-in/out adjustments, and audit history</p>
        </div>

        {isAdmin && (
          <button
            onClick={() => {
              setAdjustForm({
                productId: overview.products[0]?.id || '',
                type: 'STOCK_IN',
                quantity: 10,
                referenceNote: 'Stock replenishment',
              });
              setIsAdjustModalOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-xs transition-all shadow-lg shadow-cyan-500/20 flex items-center space-x-2"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Stock Adjustment</span>
          </button>
        )}
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-2">
            <span>Total Stock Units</span>
            <Boxes className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-2xl font-black font-mono text-slate-100">{overview.totalStockCount}</p>
          <span className="text-[10px] text-slate-500">across {overview.totalProducts} products</span>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-2">
            <span>Inventory Valuation</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black font-mono text-emerald-400">{sym}{overview.inventoryValuation.toFixed(2)}</p>
          <span className="text-[10px] text-slate-500">calculated at purchase price</span>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-2">
            <span>Low Stock Alerts</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black font-mono text-amber-400">{overview.lowStockCount}</p>
          <span className="text-[10px] text-slate-500">items below min threshold</span>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-2">
            <span>Total Products</span>
            <Boxes className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-2xl font-black font-mono text-slate-100">{overview.totalProducts}</p>
          <span className="text-[10px] text-slate-500">active catalog items</span>
        </div>
      </div>

      {/* Inventory Transaction Log Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
          <Clock className="w-5 h-5 text-cyan-400" /> Recent Inventory Transactions Log
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Date / Time</th>
                <th className="py-3 px-4">Product Name</th>
                <th className="py-3 px-4">Transaction Type</th>
                <th className="py-3 px-4">Quantity Change</th>
                <th className="py-3 px-4">Reference Note</th>
                <th className="py-3 px-4">Performed By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-500">
                    No inventory transactions recorded.
                  </td>
                </tr>
              ) : (
                transactions.map((t) => {
                  const isPositive = t.quantity > 0;

                  return (
                    <tr key={t.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 text-slate-400 text-[11px]">
                        {new Date(t.createdAt).toLocaleString()}
                      </td>

                      <td className="py-3 px-4 font-sans font-semibold text-slate-200">
                        {t.product?.name}
                      </td>

                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          t.type === 'SALE' ? 'bg-blue-950 text-blue-400 border border-blue-800/50' :
                          t.type === 'STOCK_IN' || t.type === 'RETURN' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/50' :
                          'bg-rose-950 text-rose-400 border border-rose-800/50'
                        }`}>
                          {t.type}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span className={`font-bold flex items-center gap-1 ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {isPositive ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownLeft className="w-3.5 h-3.5" />}
                          {isPositive ? `+${t.quantity}` : t.quantity}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-sans text-slate-400">
                        {t.referenceNote || '-'}
                      </td>

                      <td className="py-3 px-4 text-slate-400">
                        {t.user?.name || 'System'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* STOCK ADJUSTMENT MODAL */}
      <Modal
        isOpen={isAdjustModalOpen}
        onClose={() => setIsAdjustModalOpen(false)}
        title="Manual Stock Adjustment"
      >
        <form onSubmit={handleAdjustSubmit} className="space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/60 text-rose-300">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Select Product</label>
            <select
              value={adjustForm.productId}
              onChange={(e) => setAdjustForm({ ...adjustForm, productId: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 focus:outline-none"
            >
              {overview.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Current Stock: {p.currentStock} {p.unit})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Adjustment Type</label>
            <select
              value={adjustForm.type}
              onChange={(e) => setAdjustForm({ ...adjustForm, type: e.target.value as any })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 focus:outline-none"
            >
              <option value="STOCK_IN">Stock In (Replenish Stock)</option>
              <option value="STOCK_OUT">Stock Out (Remove Stock)</option>
              <option value="ADJUSTMENT">Reconciliation Adjustment</option>
              <option value="DAMAGED">Damaged / Expired Stock</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Quantity</label>
            <input
              type="number"
              min="1"
              required
              value={adjustForm.quantity}
              onChange={(e) => setAdjustForm({ ...adjustForm, quantity: parseInt(e.target.value) || 1 })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 font-mono focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Reference Note</label>
            <input
              type="text"
              value={adjustForm.referenceNote}
              onChange={(e) => setAdjustForm({ ...adjustForm, referenceNote: e.target.value })}
              placeholder="e.g. Supplier Invoice #8841"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 focus:outline-none"
            />
          </div>

          <div className="pt-4 flex justify-end space-x-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsAdjustModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold"
            >
              Submit Stock Adjustment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
