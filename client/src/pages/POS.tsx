import React, { useState, useEffect, useRef } from 'react';
import { usePOS } from '../context/POSContext.js';
import { useAuth } from '../context/AuthContext.js';
import api from '../services/api.js';
import { Product, Customer, Category } from '../types.js';
import { ReceiptModal } from '../components/ReceiptModal.js';
import { Modal } from '../components/Modal.js';
import {
  Search,
  Scan,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Banknote,
  QrCode,
  User,
  ShoppingBag,
  AlertCircle,
  Sparkles,
  Tag,
} from 'lucide-react';

export const POS: React.FC = () => {
  const { settings } = useAuth();
  const sym = settings?.currencySymbol || '$';

  const {
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    updateItemDiscount,
    clearCart,
    selectedCustomer,
    setSelectedCustomer,
    billDiscount,
    setBillDiscount,
    totals,
    lastInvoice,
    setLastInvoice,
  } = usePOS();

  // Product Search State
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');

  // Customers
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');

  // Payment Modal State
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'UPI' | 'CREDIT_CARD' | 'DEBIT_CARD' | 'OTHER'>('CASH');
  const [amountPaid, setAmountPaid] = useState<number>(0);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Refs for keyboard shortcuts
  const searchInputRef = useRef<HTMLInputElement>(null);
  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // Load Initial Products, Categories, Customers
  useEffect(() => {
    fetchProducts();
    fetchCategories();
    fetchCustomers();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await api.get('/products');
      setProducts(res.data);
    } catch (e) {}
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data);
    } catch (e) {}
  };

  const fetchCustomers = async () => {
    try {
      const res = await api.get('/customers');
      setCustomers(res.data);
    } catch (e) {}
  };

  // Keyboard Shortcuts Listener (F2, F4, F8, Esc)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        barcodeInputRef.current?.focus();
      } else if (e.key === 'F8') {
        e.preventDefault();
        if (cart.length > 0) {
          setAmountPaid(totals.grandTotal);
          setIsPaymentModalOpen(true);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart, totals.grandTotal]);

  // Barcode Scanner Submission
  const handleBarcodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;

    try {
      const res = await api.get(`/products/barcode/${barcodeInput.trim()}`);
      if (res.data) {
        addToCart(res.data, 1);
        setBarcodeInput('');
        setErrorMsg('');
      }
    } catch (err: any) {
      setErrorMsg(`Barcode "${barcodeInput}" not found`);
      setTimeout(() => setErrorMsg(''), 3000);
    }
  };

  // Filtered Products List
  const filteredProducts = products.filter((p) => {
    const matchesCategory = selectedCategory === 'all' || p.categoryId === selectedCategory;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.barcode.includes(q);
    return matchesCategory && matchesSearch;
  });

  // Complete Payment & Submit Sale
  const handleCompleteSale = async () => {
    if (cart.length === 0) return;
    if (paymentMethod === 'CASH' && amountPaid < totals.grandTotal) {
      setErrorMsg(`Amount paid must be at least ${sym}${totals.grandTotal.toFixed(2)}`);
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const payload = {
        customerId: selectedCustomer?.id || null,
        items: cart.map((i) => ({
          productId: i.product.id,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          discountPercentage: i.discountPercentage,
          taxPercentage: i.taxPercentage,
        })),
        billDiscount,
        paymentMethod,
        amountPaid: paymentMethod === 'CASH' ? amountPaid : totals.grandTotal,
        notes,
      };

      const res = await api.post('/invoices', payload);
      setLastInvoice(res.data);
      clearCart();
      setIsPaymentModalOpen(false);
      fetchProducts(); // Refresh stock levels
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || 'Failed to complete transaction');
    } finally {
      setIsSubmitting(false);
    }
  };

  const changeReturned = paymentMethod === 'CASH' ? Math.max(0, amountPaid - totals.grandTotal) : 0;

  return (
    <div className="h-[calc(100vh-6rem)] flex flex-col lg:flex-row gap-6 font-sans">
      {/* LEFT COLUMN: Product Catalog & Search (60%) */}
      <div className="flex-1 flex flex-col gap-4 min-w-0">
        {/* Search & Barcode Header */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
          {/* Name/SKU Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search product by name or SKU... (F2)"
              className="w-full bg-slate-950/80 border border-slate-800 focus:border-cyan-500 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-500 focus:outline-none transition-colors"
            />
          </div>

          {/* Barcode Scanner Input */}
          <form onSubmit={handleBarcodeSubmit} className="relative w-full sm:w-64">
            <Scan className="w-4 h-4 text-cyan-400 absolute left-3.5 top-3.5" />
            <input
              ref={barcodeInputRef}
              type="text"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="Scan Barcode... (F4)"
              className="w-full bg-cyan-950/20 border border-cyan-800/60 focus:border-cyan-400 rounded-xl py-2.5 pl-10 pr-4 text-sm text-cyan-100 placeholder-cyan-600/70 focus:outline-none transition-colors font-mono"
            />
          </form>
        </div>

        {/* Category Pills */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              selectedCategory === 'all'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            All Products ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                  : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/60 text-rose-300 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 pr-1">
          {filteredProducts.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center py-16 text-slate-500">
              <ShoppingBag className="w-12 h-12 mb-3 stroke-1 text-slate-600" />
              <p className="text-sm font-medium">No products match search criteria.</p>
            </div>
          ) : (
            filteredProducts.map((product) => {
              const isOutStock = product.currentStock <= 0;
              const isLowStock = product.currentStock <= product.minStockThreshold;

              return (
                <div
                  key={product.id}
                  onClick={() => !isOutStock && addToCart(product, 1)}
                  className={`group relative bg-slate-900/80 hover:bg-slate-800/80 border border-slate-800 hover:border-cyan-500/50 rounded-2xl p-3.5 flex flex-col justify-between cursor-pointer transition-all duration-200 shadow-lg ${
                    isOutStock ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-1 mb-2">
                      <span className="text-[10px] font-mono text-slate-500 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                        {product.barcode}
                      </span>
                      {isLowStock && !isOutStock && (
                        <span className="text-[9px] font-bold text-amber-400 bg-amber-950/60 border border-amber-800/50 px-1.5 py-0.5 rounded">
                          Low: {product.currentStock}
                        </span>
                      )}
                      {isOutStock && (
                        <span className="text-[9px] font-bold text-rose-400 bg-rose-950/60 border border-rose-800/50 px-1.5 py-0.5 rounded">
                          Out of Stock
                        </span>
                      )}
                    </div>

                    <h4 className="text-xs font-semibold text-slate-200 group-hover:text-cyan-300 line-clamp-2 mb-1">
                      {product.name}
                    </h4>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-800/60 flex items-end justify-between">
                    <div>
                      <span className="text-sm font-bold text-slate-100 font-mono">
                        {sym}{product.sellingPrice.toFixed(2)}
                      </span>
                      <span className="text-[10px] text-slate-400 block font-mono">
                        Stock: {product.currentStock} {product.unit}
                      </span>
                    </div>
                    <button
                      disabled={isOutStock}
                      className="w-7 h-7 rounded-lg bg-cyan-500/20 hover:bg-cyan-500 text-cyan-400 hover:text-slate-950 flex items-center justify-center transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: POS Cart & Checkout (40%) */}
      <div className="w-full lg:w-[420px] bg-slate-900/95 border border-slate-800 rounded-3xl flex flex-col shadow-2xl overflow-hidden">
        {/* Cart Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900">
          <div className="flex items-center space-x-2">
            <ShoppingBag className="w-5 h-5 text-cyan-400" />
            <h3 className="font-bold text-slate-100 text-base">Current Cart</h3>
            <span className="bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 text-xs font-mono font-bold px-2 py-0.5 rounded-full">
              {cart.reduce((s, i) => s + i.quantity, 0)} items
            </span>
          </div>

          <button
            onClick={clearCart}
            disabled={cart.length === 0}
            className="text-xs text-rose-400 hover:text-rose-300 disabled:opacity-30 font-medium transition-colors"
          >
            Clear Cart (Esc)
          </button>
        </div>

        {/* Customer Selector */}
        <div className="p-3 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center space-x-2">
            <User className="w-4 h-4 text-slate-400" />
            <select
              value={selectedCustomer?.id || ''}
              onChange={(e) => {
                const c = customers.find((cust) => cust.id === e.target.value);
                setSelectedCustomer(c || null);
              }}
              className="flex-1 bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-xl py-1.5 px-3 focus:outline-none focus:border-cyan-500"
            >
              <option value="">Walk-in Customer (Guest)</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center py-12 text-slate-500">
              <ShoppingBag className="w-10 h-10 mb-2 stroke-1 text-slate-600" />
              <p className="text-xs font-medium">Cart is empty.</p>
              <p className="text-[11px] text-slate-600 mt-1">Scan barcode or click products to add.</p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.product.id}
                className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 flex items-center justify-between gap-2"
              >
                <div className="flex-1 min-w-0">
                  <h5 className="text-xs font-semibold text-slate-200 truncate">{item.product.name}</h5>
                  <div className="flex items-center space-x-2 text-[11px] text-slate-400 font-mono mt-0.5">
                    <span>{sym}{item.unitPrice.toFixed(2)}</span>
                    {item.taxPercentage > 0 && (
                      <span className="text-[10px] text-slate-500">+Tax {item.taxPercentage}%</span>
                    )}
                  </div>
                </div>

                {/* Qty Controls */}
                <div className="flex items-center space-x-1.5 bg-slate-900 border border-slate-800 rounded-lg p-1">
                  <button
                    onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                    className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-6 text-center font-mono text-xs font-bold text-slate-200">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                    className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>

                {/* Line Total */}
                <div className="text-right min-w-[70px]">
                  <span className="text-xs font-bold font-mono text-slate-100 block">
                    {sym}{item.lineTotal.toFixed(2)}
                  </span>
                  <button
                    onClick={() => removeFromCart(item.product.id)}
                    className="text-rose-400/80 hover:text-rose-400 text-[10px] p-0.5 mt-0.5"
                  >
                    <Trash2 className="w-3.5 h-3.5 ml-auto" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Bill Discount & Totals Summary */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/90 space-y-2">
          {/* Bill Level Discount Input */}
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-cyan-400" /> Bill Discount ({sym}):
            </span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={billDiscount || ''}
              onChange={(e) => setBillDiscount(parseFloat(e.target.value) || 0)}
              placeholder="0.00"
              className="w-20 bg-slate-900 border border-slate-800 text-right text-xs rounded-lg py-1 px-2 text-cyan-400 font-mono focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="space-y-1 pt-1 text-xs font-mono">
            <div className="flex justify-between text-slate-400">
              <span>Subtotal:</span>
              <span>{sym}{totals.subtotal.toFixed(2)}</span>
            </div>
            {totals.discountTotal > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Total Discount:</span>
                <span>-{sym}{totals.discountTotal.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-400">
              <span>Tax Total:</span>
              <span>{sym}{totals.taxTotal.toFixed(2)}</span>
            </div>
          </div>

          {/* Payable Amount Banner */}
          <div className="bg-gradient-to-r from-slate-900 to-slate-800 border border-slate-700/80 rounded-2xl p-3 flex justify-between items-center mt-2">
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-mono block">
                Total Payable
              </span>
              <span className="text-xl font-black font-mono text-cyan-400">
                {sym}{totals.grandTotal.toFixed(2)}
              </span>
            </div>
            <button
              disabled={cart.length === 0}
              onClick={() => {
                setAmountPaid(totals.grandTotal);
                setIsPaymentModalOpen(true);
              }}
              className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-40 text-white font-bold px-5 py-2.5 rounded-xl text-sm transition-all duration-200 shadow-lg shadow-cyan-500/20"
            >
              Checkout (F8)
            </button>
          </div>
        </div>
      </div>

      {/* PAYMENT MODAL */}
      <Modal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        title="Process Payment"
        maxWidth="max-w-lg"
      >
        <div className="space-y-5">
          {/* Payable Banner */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 text-center">
            <p className="text-xs text-slate-400 font-mono uppercase tracking-wider">Total Amount Due</p>
            <h2 className="text-3xl font-black text-cyan-400 font-mono mt-1">
              {sym}{totals.grandTotal.toFixed(2)}
            </h2>
          </div>

          {/* Payment Method Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 font-mono">
              Payment Method
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'CASH', label: 'Cash', icon: Banknote },
                { id: 'UPI', label: 'UPI / QR', icon: QrCode },
                { id: 'CREDIT_CARD', label: 'Credit Card', icon: CreditCard },
                { id: 'DEBIT_CARD', label: 'Debit Card', icon: CreditCard },
                { id: 'OTHER', label: 'Other', icon: Sparkles },
              ].map((pm) => {
                const Icon = pm.icon;
                const isSelected = paymentMethod === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethod(pm.id as any)}
                    className={`p-3 rounded-xl border flex flex-col items-center justify-center space-y-1.5 transition-all ${
                      isSelected
                        ? 'bg-cyan-950/50 border-cyan-500 text-cyan-300 shadow-md shadow-cyan-500/10'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-xs font-medium">{pm.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cash Payment Details & Change Calculator */}
          {paymentMethod === 'CASH' && (
            <div className="space-y-3 bg-slate-950/60 p-4 border border-slate-800 rounded-2xl">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1 font-mono">
                  Amount Received ({sym})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={totals.grandTotal}
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl py-2.5 px-3 text-lg font-mono font-bold text-cyan-300 focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Quick Cash Buttons */}
              <div className="flex gap-2">
                {[totals.grandTotal, 10, 20, 50, 100].map((amt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAmountPaid(amt)}
                    className="flex-1 py-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-mono text-slate-300 rounded-lg"
                  >
                    {idx === 0 ? 'Exact' : `${sym}${amt}`}
                  </button>
                ))}
              </div>

              {/* Change Returned Indicator */}
              <div className="flex justify-between items-center pt-2 border-t border-slate-800 text-sm">
                <span className="text-slate-400 font-mono">Change to Return:</span>
                <span className={`font-mono font-bold text-lg ${changeReturned >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {sym}{changeReturned.toFixed(2)}
                </span>
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1 font-mono">
              Transaction Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add optional notes..."
              className="w-full bg-slate-950/80 border border-slate-800 text-xs rounded-xl py-2 px-3 text-slate-200 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <button
            onClick={handleCompleteSale}
            disabled={isSubmitting}
            className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-bold py-3.5 rounded-xl text-base transition-all duration-200 shadow-lg shadow-emerald-500/20 disabled:opacity-50"
          >
            {isSubmitting ? 'Processing Transaction...' : 'Complete & Generate Invoice'}
          </button>
        </div>
      </Modal>

      {/* RECEIPT MODAL */}
      <ReceiptModal invoice={lastInvoice} onClose={() => setLastInvoice(null)} />
    </div>
  );
};
