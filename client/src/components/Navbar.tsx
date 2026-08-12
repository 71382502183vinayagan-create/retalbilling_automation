import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.js';
import { LogOut, ShoppingBag, AlertTriangle, User as UserIcon, ShieldCheck } from 'lucide-react';
import api from '../services/api.js';
import { Product } from '../types.js';

export const Navbar: React.FC = () => {
  const { user, logout, settings } = useAuth();
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);
  const [showAlerts, setShowAlerts] = useState(false);

  useEffect(() => {
    const checkLowStock = async () => {
      try {
        const res = await api.get('/inventory/low-stock');
        setLowStockProducts(res.data);
      } catch (e) {}
    };
    checkLowStock();
    const interval = setInterval(checkLowStock, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="h-16 bg-slate-900/90 border-b border-slate-800 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-30">
      {/* Store Brand */}
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
          <ShoppingBag className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="font-bold text-slate-100 text-lg leading-tight tracking-wide">
            {settings?.storeName || 'Apex Retail POS'}
          </h1>
          <p className="text-xs text-slate-400 font-mono">Automated Billing System</p>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-4">
        {/* Low Stock Alerts Badge */}
        <div className="relative">
          <button
            onClick={() => setShowAlerts(!showAlerts)}
            className="relative p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-300 transition-colors flex items-center space-x-2"
            title="Low Stock Alerts"
          >
            <AlertTriangle className={`w-4 h-4 ${lowStockProducts.length > 0 ? 'text-amber-400 animate-pulse' : 'text-slate-400'}`} />
            {lowStockProducts.length > 0 && (
              <span className="bg-amber-500 text-slate-950 font-bold text-xs px-2 py-0.5 rounded-full font-mono">
                {lowStockProducts.length} Alert{lowStockProducts.length > 1 ? 's' : ''}
              </span>
            )}
          </button>

          {showAlerts && (
            <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-50 p-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
                <h3 className="font-semibold text-slate-200 text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" /> Low Stock Products
                </h3>
                <span className="text-xs text-slate-400 font-mono">{lowStockProducts.length} items</span>
              </div>
              <div className="max-h-60 overflow-y-auto space-y-2">
                {lowStockProducts.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-4">All products have healthy stock level.</p>
                ) : (
                  lowStockProducts.map((p) => (
                    <div key={p.id} className="flex justify-between items-center bg-slate-800/50 p-2.5 rounded-lg border border-amber-500/20">
                      <div>
                        <p className="text-xs font-medium text-slate-200">{p.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono">SKU: {p.sku}</p>
                      </div>
                      <div className="text-right font-mono">
                        <span className="text-xs font-bold text-amber-400">{p.currentStock} {p.unit}</span>
                        <p className="text-[10px] text-slate-500">Min: {p.minStockThreshold}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Pill */}
        <div className="flex items-center space-x-3 bg-slate-800/70 border border-slate-700/80 px-3 py-1.5 rounded-xl">
          <div className="w-8 h-8 rounded-lg bg-cyan-950 border border-cyan-800/50 flex items-center justify-center text-cyan-400">
            {user?.role === 'ADMIN' ? <ShieldCheck className="w-4 h-4 text-cyan-400" /> : <UserIcon className="w-4 h-4 text-slate-300" />}
          </div>
          <div className="text-left">
            <p className="text-xs font-semibold text-slate-200 leading-tight">{user?.name}</p>
            <span className={`text-[10px] uppercase font-bold tracking-wider font-mono px-1.5 py-0.2 rounded ${
              user?.role === 'ADMIN' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' : 'bg-slate-700 text-slate-300'
            }`}>
              {user?.role}
            </span>
          </div>
        </div>

        {/* Logout */}
        <button
          onClick={logout}
          className="p-2 rounded-xl bg-slate-800/80 hover:bg-rose-950/40 hover:text-rose-400 border border-slate-700 hover:border-rose-800/50 text-slate-400 transition-colors"
          title="Sign Out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
