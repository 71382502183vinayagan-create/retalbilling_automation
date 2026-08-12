import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product, Customer, CartItem, Invoice } from '../types.js';

interface POSContextType {
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  updateItemDiscount: (productId: string, discountPercentage: number) => void;
  clearCart: () => void;
  selectedCustomer: Customer | null;
  setSelectedCustomer: (customer: Customer | null) => void;
  billDiscount: number;
  setBillDiscount: (amount: number) => void;
  totals: {
    subtotal: number;
    taxTotal: number;
    discountTotal: number;
    grandTotal: number;
  };
  lastInvoice: Invoice | null;
  setLastInvoice: (inv: Invoice | null) => void;
}

const POSContext = createContext<POSContextType | undefined>(undefined);

export const POSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [billDiscount, setBillDiscount] = useState<number>(0);
  const [lastInvoice, setLastInvoice] = useState<Invoice | null>(null);

  const calculateItemTotals = (item: CartItem): CartItem => {
    const qty = Math.max(1, item.quantity);
    const unitPriceCents = Math.round(item.unitPrice * 100);
    const lineBaseCents = qty * unitPriceCents;

    const discountCents = Math.round(lineBaseCents * (item.discountPercentage / 100));
    const subtotalCents = lineBaseCents - discountCents;
    const taxCents = Math.round(subtotalCents * (item.taxPercentage / 100));
    const lineTotalCents = subtotalCents + taxCents;

    return {
      ...item,
      quantity: qty,
      subtotal: Number((subtotalCents / 100).toFixed(2)),
      discountAmount: Number((discountCents / 100).toFixed(2)),
      taxAmount: Number((taxCents / 100).toFixed(2)),
      lineTotal: Number((lineTotalCents / 100).toFixed(2)),
    };
  };

  const addToCart = (product: Product, quantity: number = 1) => {
    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex((item) => item.product.id === product.id);
      if (existingIndex > -1) {
        const updated = [...prevCart];
        const newQty = updated[existingIndex].quantity + quantity;
        updated[existingIndex] = calculateItemTotals({
          ...updated[existingIndex],
          quantity: newQty,
        });
        return updated;
      } else {
        const newItem: CartItem = {
          product,
          quantity,
          unitPrice: product.sellingPrice,
          discountPercentage: product.discountPercentage || 0,
          taxPercentage: product.taxPercentage || 0,
          subtotal: 0,
          discountAmount: 0,
          taxAmount: 0,
          lineTotal: 0,
        };
        return [...prevCart, calculateItemTotals(newItem)];
      }
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) => {
        if (item.product.id === productId) {
          return calculateItemTotals({ ...item, quantity });
        }
        return item;
      })
    );
  };

  const updateItemDiscount = (productId: string, discountPercentage: number) => {
    const disc = Math.min(100, Math.max(0, discountPercentage));
    setCart((prev) =>
      prev.map((item) => {
        if (item.product.id === productId) {
          return calculateItemTotals({ ...item, discountPercentage: disc });
        }
        return item;
      })
    );
  };

  const clearCart = () => {
    setCart([]);
    setSelectedCustomer(null);
    setBillDiscount(0);
  };

  // Grand Totals Calculation
  let grossSubtotalCents = 0;
  let taxTotalCents = 0;
  let itemDiscountTotalCents = 0;

  for (const item of cart) {
    grossSubtotalCents += Math.round(item.subtotal * 100);
    taxTotalCents += Math.round(item.taxAmount * 100);
    itemDiscountTotalCents += Math.round(item.discountAmount * 100);
  }

  const billDiscountCents = Math.min(grossSubtotalCents, Math.round(billDiscount * 100));
  const totalDiscountCents = itemDiscountTotalCents + billDiscountCents;
  const netSubtotalCents = Math.max(0, grossSubtotalCents - billDiscountCents);
  const grandTotalCents = netSubtotalCents + taxTotalCents;

  const totals = {
    subtotal: Number((grossSubtotalCents / 100).toFixed(2)),
    taxTotal: Number((taxTotalCents / 100).toFixed(2)),
    discountTotal: Number((totalDiscountCents / 100).toFixed(2)),
    grandTotal: Number((grandTotalCents / 100).toFixed(2)),
  };

  return (
    <POSContext.Provider
      value={{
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
      }}
    >
      {children}
    </POSContext.Provider>
  );
};

export const usePOS = () => {
  const context = useContext(POSContext);
  if (!context) throw new Error('usePOS must be used within a POSProvider');
  return context;
};
