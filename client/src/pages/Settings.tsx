import React, { useState, useEffect } from 'react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.js';
import { Settings as SettingsIcon, Save, CheckCircle2 } from 'lucide-react';

export const Settings: React.FC = () => {
  const { refreshSettings } = useAuth();
  const [formData, setFormData] = useState({
    storeName: 'Apex Retail Supermarket',
    storeAddress: '123 Commerce Avenue, Suite 400, New York, NY 10001',
    storePhone: '+1 (555) 019-2834',
    storeEmail: 'contact@apexretail.com',
    currencySymbol: '$',
    taxRegistrationNo: 'TAX-998877665',
    enableNegativeStock: false,
    defaultTaxPercentage: 8.5,
  });

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await api.get('/settings');
      if (res.data) setFormData(res.data);
    } catch (e) {}
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      await api.put('/settings', formData);
      await refreshSettings();
      setMsg('Store settings saved successfully!');
    } catch (err: any) {
      setMsg(err.response?.data?.error || 'Failed to save store settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6">
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2.5">
          <SettingsIcon className="w-6 h-6 text-cyan-400" /> Store Branding & Configuration
        </h2>
        <p className="text-xs text-slate-400 mt-1">Configure store receipt details, tax registration numbers, currency symbols and inventory business rules</p>
      </div>

      {msg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-800/60 text-emerald-300 text-xs flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-5 text-xs">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-slate-300 font-semibold mb-1">Store Name (Receipt Header)</label>
            <input
              type="text"
              required
              value={formData.storeName}
              onChange={(e) => setFormData({ ...formData, storeName: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-slate-300 font-semibold mb-1">Store Address</label>
            <input
              type="text"
              required
              value={formData.storeAddress}
              onChange={(e) => setFormData({ ...formData, storeAddress: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Store Phone</label>
            <input
              type="text"
              required
              value={formData.storePhone}
              onChange={(e) => setFormData({ ...formData, storePhone: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Store Email</label>
            <input
              type="email"
              required
              value={formData.storeEmail}
              onChange={(e) => setFormData({ ...formData, storeEmail: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Currency Symbol</label>
            <input
              type="text"
              required
              value={formData.currencySymbol}
              onChange={(e) => setFormData({ ...formData, currencySymbol: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Tax Registration No (VAT/GST)</label>
            <input
              type="text"
              required
              value={formData.taxRegistrationNo}
              onChange={(e) => setFormData({ ...formData, taxRegistrationNo: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Default Tax Percentage (%)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={formData.defaultTaxPercentage}
              onChange={(e) => setFormData({ ...formData, defaultTaxPercentage: parseFloat(e.target.value) || 0 })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex items-center space-x-3 pt-6">
            <input
              type="checkbox"
              id="negStock"
              checked={formData.enableNegativeStock}
              onChange={(e) => setFormData({ ...formData, enableNegativeStock: e.target.checked })}
              className="w-4 h-4 rounded bg-slate-950 border-slate-800 text-cyan-500 focus:ring-cyan-500"
            />
            <label htmlFor="negStock" className="text-slate-200 font-semibold cursor-pointer">
              Enable Negative Inventory Billing
            </label>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold shadow-lg shadow-cyan-500/20 flex items-center space-x-2"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Configuration'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
