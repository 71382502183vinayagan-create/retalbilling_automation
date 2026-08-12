import React, { useState, useEffect } from 'react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.js';
import { AuditLog } from '../types.js';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { BarChart3, TrendingUp, DollarSign, Calendar, ShieldAlert } from 'lucide-react';

export const Reports: React.FC = () => {
  const { settings } = useAuth();
  const sym = settings?.currencySymbol || '$';

  const [dashboard, setDashboard] = useState<any>(null);
  const [salesData, setSalesData] = useState<any>(null);
  const [breakdown, setBreakdown] = useState<any>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const COLORS = ['#0284c7', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const [dashRes, salesRes, breakRes, payRes, auditRes] = await Promise.all([
        api.get('/reports/dashboard'),
        api.get('/reports/sales'),
        api.get('/reports/breakdown'),
        api.get('/reports/payments'),
        api.get('/reports/audit-logs'),
      ]);

      setDashboard(dashRes.data);
      setSalesData(salesRes.data);
      setBreakdown(breakRes.data);
      setPayments(payRes.data);
      setAuditLogs(auditRes.data);
    } catch (e) {}
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-6">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-cyan-400" /> Executive Business & Sales Reports
          </h2>
          <p className="text-xs text-slate-400 mt-1">Real-time revenue metrics, product breakdown, payment distribution, and security audit logs</p>
        </div>
      </div>

      {/* Metric Cards */}
      {dashboard && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
            <div className="flex justify-between text-xs text-slate-400 font-mono mb-2">
              <span>Today's Sales</span>
              <DollarSign className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-black font-mono text-emerald-400">{sym}{dashboard.todaySales.toFixed(2)}</p>
            <span className="text-[10px] text-slate-500 font-mono">{dashboard.todayBillsCount} bills processed today</span>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
            <div className="flex justify-between text-xs text-slate-400 font-mono mb-2">
              <span>Average Bill Value</span>
              <TrendingUp className="w-4 h-4 text-cyan-400" />
            </div>
            <p className="text-2xl font-black font-mono text-cyan-400">{sym}{dashboard.avgBillValue.toFixed(2)}</p>
            <span className="text-[10px] text-slate-500 font-mono">per customer basket</span>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
            <div className="flex justify-between text-xs text-slate-400 font-mono mb-2">
              <span>Inventory Valuation</span>
              <DollarSign className="w-4 h-4 text-blue-400" />
            </div>
            <p className="text-2xl font-black font-mono text-slate-100">{sym}{dashboard.inventoryValuation.toFixed(2)}</p>
            <span className="text-[10px] text-slate-500 font-mono">asset value in stock</span>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
            <div className="flex justify-between text-xs text-slate-400 font-mono mb-2">
              <span>Total Customers</span>
              <Calendar className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-2xl font-black font-mono text-slate-100">{dashboard.totalCustomers}</p>
            <span className="text-[10px] text-slate-500 font-mono">registered store clients</span>
          </div>
        </div>
      )}

      {/* Interactive Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Trend Bar Chart */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-200">Revenue Sales Trend</h3>
          <div className="h-64">
            {salesData?.salesTrend && salesData.salesTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={salesData.salesTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                  />
                  <Bar dataKey="totalSales" name="Sales ($)" fill="#0284c7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500 text-xs">No sales trend data yet.</div>
            )}
          </div>
        </div>

        {/* Category Sales Distribution Pie Chart */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-200">Category Sales Breakdown</h3>
          <div className="h-64 flex items-center justify-center">
            {breakdown?.categorySales && breakdown.categorySales.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={breakdown.categorySales}
                    dataKey="totalRevenue"
                    nameKey="categoryName"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ categoryName, percent }) => `${categoryName} (${(percent * 100).toFixed(0)}%)`}
                  >
                    {breakdown.categorySales.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500 text-xs">No category sales data yet.</div>
            )}
          </div>
        </div>
      </div>

      {/* Audit Logs Viewer */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-cyan-400" /> Administrative Audit Log
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Target Entity</th>
                <th className="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-slate-500">
                    No audit logs recorded.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40">
                    <td className="py-3 px-4 text-slate-400">{new Date(log.createdAt).toLocaleString()}</td>
                    <td className="py-3 px-4 font-sans text-slate-200">{log.user?.name || 'System'}</td>
                    <td className="py-3 px-4">
                      <span className="bg-cyan-950 text-cyan-400 px-2 py-0.5 rounded border border-cyan-800/50 text-[10px]">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-300">{log.entity}</td>
                    <td className="py-3 px-4 font-sans text-slate-400">{log.details || '-'}</td>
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
