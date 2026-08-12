import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import {
  ShoppingCart,
  Package,
  Boxes,
  FileText,
  RotateCcw,
  Users,
  BarChart3,
  Settings,
  UserCheck,
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { isAdmin } = useAuth();

  const navItems = [
    { to: '/', label: 'POS Terminal', icon: ShoppingCart, role: 'all' },
    { to: '/products', label: 'Products', icon: Package, role: 'all' },
    { to: '/inventory', label: 'Inventory', icon: Boxes, role: 'all' },
    { to: '/invoices', label: 'Billing History', icon: FileText, role: 'all' },
    { to: '/returns', label: 'Returns & Refunds', icon: RotateCcw, role: 'all' },
    { to: '/customers', label: 'Customers', icon: Users, role: 'all' },
    { to: '/reports', label: 'Sales & Reports', icon: BarChart3, role: 'admin' },
    { to: '/users', label: 'Users & Roles', icon: UserCheck, role: 'admin' },
    { to: '/settings', label: 'Store Settings', icon: Settings, role: 'admin' },
  ];

  return (
    <aside className="w-64 bg-slate-900/90 border-r border-slate-800 flex flex-col justify-between p-4 min-h-[calc(100vh-4rem)]">
      <nav className="space-y-1.5">
        <p className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono mb-2">
          Navigation Menu
        </p>
        {navItems.map((item) => {
          if (item.role === 'admin' && !isAdmin) return null;
          const Icon = item.icon;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-500/20 to-blue-600/10 text-cyan-400 border border-cyan-500/30 shadow-md shadow-cyan-500/5'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* POS Quick Shortcut Card */}
      <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5 text-xs text-slate-400">
        <p className="font-semibold text-slate-300 text-xs mb-1 font-mono">⚡ POS Shortcuts</p>
        <div className="grid grid-cols-2 gap-1 text-[11px] font-mono text-slate-400">
          <span><kbd className="bg-slate-800 px-1 py-0.5 rounded text-cyan-400">F2</kbd> Search</span>
          <span><kbd className="bg-slate-800 px-1 py-0.5 rounded text-cyan-400">F4</kbd> Barcode</span>
          <span><kbd className="bg-slate-800 px-1 py-0.5 rounded text-cyan-400">F8</kbd> Pay Modal</span>
          <span><kbd className="bg-slate-800 px-1 py-0.5 rounded text-cyan-400">Esc</kbd> Clear/Close</span>
        </div>
      </div>
    </aside>
  );
};
