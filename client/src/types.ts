export interface User {
  id: string;
  username: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'CASHIER';
  status: 'ACTIVE' | 'INACTIVE';
  createdAt?: string;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  _count?: { products: number };
}

export interface Brand {
  id: string;
  name: string;
  description?: string;
  _count?: { products: number };
}

export interface Supplier {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  company?: string;
  _count?: { products: number };
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  categoryId?: string | null;
  category?: Category | null;
  brandId?: string | null;
  brand?: Brand | null;
  supplierId?: string | null;
  supplier?: Supplier | null;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
  taxPercentage: number;
  discountPercentage: number;
  currentStock: number;
  minStockThreshold: number;
  image?: string | null;
  isDeleted?: boolean;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  totalPurchases: number;
  createdAt?: string;
  _count?: { invoices: number };
}

export interface CartItem {
  product: Product;
  quantity: number;
  unitPrice: number;
  discountPercentage: number;
  fixedDiscount?: number;
  taxPercentage: number;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  lineTotal: number;
}

export interface InvoiceItem {
  id: string;
  invoiceId: string;
  productId: string;
  product: Product;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  taxAmount: number;
  lineTotal: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  customerId?: string | null;
  customer?: Customer | null;
  cashierId: string;
  cashier?: { id: string; name: string; username: string };
  subtotal: number;
  taxTotal: number;
  discountTotal: number;
  grandTotal: number;
  paymentMethod: 'CASH' | 'UPI' | 'CREDIT_CARD' | 'DEBIT_CARD' | 'OTHER';
  paymentStatus: 'PAID' | 'PARTIAL' | 'REFUNDED';
  amountPaid: number;
  changeReturned: number;
  status: 'COMPLETED' | 'RETURNED' | 'PARTIALLY_RETURNED' | 'CANCELLED';
  notes?: string | null;
  createdAt: string;
  items: InvoiceItem[];
  returns?: Return[];
}

export interface ReturnItem {
  id: string;
  returnId: string;
  productId: string;
  product: Product;
  quantity: number;
  unitPrice: number;
  isDamaged: boolean;
  refundAmount: number;
}

export interface Return {
  id: string;
  invoiceId: string;
  invoice?: { invoiceNumber: string; grandTotal: number };
  returnNumber: string;
  cashierId: string;
  cashier?: { name: string; username: string };
  totalRefundAmount: number;
  reason?: string;
  createdAt: string;
  items: ReturnItem[];
}

export interface InventoryTransaction {
  id: string;
  productId: string;
  product: { id: string; name: string; sku: string; barcode: string; unit: string };
  type: 'STOCK_IN' | 'STOCK_OUT' | 'ADJUSTMENT' | 'SALE' | 'RETURN' | 'DAMAGED';
  quantity: number;
  referenceNote?: string;
  userId?: string;
  user?: { id: string; name: string; username: string };
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId?: string;
  user?: { name: string; username: string; role: string };
  action: string;
  entity: string;
  entityId?: string;
  details?: string;
  ipAddress?: string;
  createdAt: string;
}

export interface StoreSettings {
  id?: string;
  storeName: string;
  storeAddress: string;
  storePhone: string;
  storeEmail: string;
  currencySymbol: string;
  taxRegistrationNo: string;
  enableNegativeStock: boolean;
  defaultTaxPercentage: number;
}
