import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // 1. Store Settings
  await prisma.storeSettings.deleteMany();
  await prisma.storeSettings.create({
    data: {
      storeName: 'Apex Retail Supermarket',
      storeAddress: '123 Commerce Avenue, Suite 400, New York, NY 10001',
      storePhone: '+1 (555) 019-2834',
      storeEmail: 'contact@apexretail.com',
      currencySymbol: '$',
      taxRegistrationNo: 'TAX-998877665',
      enableNegativeStock: false,
      defaultTaxPercentage: 8.5,
    },
  });

  // 2. Clear Existing Data
  await prisma.auditLog.deleteMany();
  await prisma.returnItem.deleteMany();
  await prisma.return.deleteMany();
  await prisma.invoiceItem.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.inventoryTransaction.deleteMany();
  await prisma.product.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  // 3. Create Users
  const passwordHash = await bcrypt.hash('admin123', 10);
  const cashierPasswordHash = await bcrypt.hash('cashier123', 10);

  const admin = await prisma.user.create({
    data: {
      username: 'admin',
      email: 'admin@apexretail.com',
      passwordHash,
      name: 'System Administrator',
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });

  const cashier = await prisma.user.create({
    data: {
      username: 'cashier',
      email: 'cashier@apexretail.com',
      passwordHash: cashierPasswordHash,
      name: 'Sarah Connor',
      role: 'CASHIER',
      status: 'ACTIVE',
    },
  });

  console.log('✅ Users created: admin (admin/admin123), cashier (cashier/cashier123)');

  // 4. Categories
  const catBeverages = await prisma.category.create({ data: { name: 'Beverages', description: 'Soft drinks, juices, coffee, tea' } });
  const catBakery = await prisma.category.create({ data: { name: 'Bakery & Snacks', description: 'Bread, chips, biscuits, snacks' } });
  const catDairy = await prisma.category.create({ data: { name: 'Dairy & Refrigerated', description: 'Milk, cheese, butter, yogurt' } });
  const catHousehold = await prisma.category.create({ data: { name: 'Household & Cleaning', description: 'Detergents, soaps, paper towels' } });
  const catPersonal = await prisma.category.create({ data: { name: 'Personal Care', description: 'Shampoo, toothpaste, skincare' } });
  const catProduce = await prisma.category.create({ data: { name: 'Fresh Produce', description: 'Fruits, vegetables, fresh herbs' } });

  // 5. Brands
  const brandNestle = await prisma.brand.create({ data: { name: 'Nestle', description: 'Global food and beverage company' } });
  const brandPepsi = await prisma.brand.create({ data: { name: 'PepsiCo', description: 'Snacks and beverages' } });
  const brandUnilever = await prisma.brand.create({ data: { name: 'Unilever', description: 'Personal care and consumer goods' } });
  const brandPG = await prisma.brand.create({ data: { name: 'P&G', description: 'Procter & Gamble products' } });
  const brandOrganic = await prisma.brand.create({ data: { name: 'Organic Valley', description: 'Fresh organic farm produce & dairy' } });

  // 6. Suppliers
  const supGlobal = await prisma.supplier.create({
    data: {
      name: 'Global Foods Wholesalers',
      phone: '+1 800-555-0100',
      email: 'orders@globalfoods.com',
      address: '789 Logistics Way, Jersey City, NJ',
      company: 'Global Foods Inc',
    },
  });

  const supConsumer = await prisma.supplier.create({
    data: {
      name: 'Metro Consumer Goods Supply',
      phone: '+1 800-555-0200',
      email: 'supply@metroconsumer.com',
      address: '456 Warehouse Blvd, Newark, NJ',
      company: 'Metro Supply Co',
    },
  });

  // 7. Customers
  const cust1 = await prisma.customer.create({
    data: { name: 'John Doe', phone: '555-123-4567', email: 'johndoe@gmail.com', address: '12 Oak Street, NY', totalPurchases: 145.50 },
  });
  const cust2 = await prisma.customer.create({
    data: { name: 'Jane Smith', phone: '555-987-6543', email: 'janesmith@yahoo.com', address: '88 Maple Ave, NY', totalPurchases: 89.20 },
  });
  const cust3 = await prisma.customer.create({
    data: { name: 'Alex Johnson', phone: '555-456-7890', email: 'alex.j@outlook.com', address: '45 Pine Rd, NY', totalPurchases: 310.00 },
  });

  console.log('✅ Categories, Brands, Suppliers & Customers seeded');

  // 8. Products (22 products with realistic barcodes and stock)
  const productsData = [
    {
      name: 'Nescafé Classic Instant Coffee 200g',
      sku: 'SKU-COF-001',
      barcode: '8901058001011',
      categoryId: catBeverages.id,
      brandId: brandNestle.id,
      supplierId: supGlobal.id,
      unit: 'pack',
      purchasePrice: 6.50,
      sellingPrice: 9.99,
      taxPercentage: 8.5,
      discountPercentage: 0.0,
      currentStock: 45,
      minStockThreshold: 10,
    },
    {
      name: 'Coca-Cola Zero Sugar 2L Bottle',
      sku: 'SKU-BEV-002',
      barcode: '5449000131805',
      categoryId: catBeverages.id,
      brandId: brandPepsi.id,
      supplierId: supGlobal.id,
      unit: 'bottle',
      purchasePrice: 1.20,
      sellingPrice: 2.49,
      taxPercentage: 8.5,
      discountPercentage: 5.0,
      currentStock: 120,
      minStockThreshold: 20,
    },
    {
      name: 'Lays Classic Potato Chips 180g',
      sku: 'SKU-SNK-003',
      barcode: '028400040112',
      categoryId: catBakery.id,
      brandId: brandPepsi.id,
      supplierId: supGlobal.id,
      unit: 'pack',
      purchasePrice: 2.00,
      sellingPrice: 3.79,
      taxPercentage: 8.5,
      discountPercentage: 0.0,
      currentStock: 85,
      minStockThreshold: 15,
    },
    {
      name: 'Organic Whole Milk 1 Gallon',
      sku: 'SKU-DRY-004',
      barcode: '093966000103',
      categoryId: catDairy.id,
      brandId: brandOrganic.id,
      supplierId: supGlobal.id,
      unit: 'gallon',
      purchasePrice: 3.50,
      sellingPrice: 5.49,
      taxPercentage: 0.0,
      discountPercentage: 0.0,
      currentStock: 30,
      minStockThreshold: 8,
    },
    {
      name: 'Amul Butter Salted 500g',
      sku: 'SKU-DRY-005',
      barcode: '8901262010052',
      categoryId: catDairy.id,
      brandId: brandOrganic.id,
      supplierId: supGlobal.id,
      unit: 'pack',
      purchasePrice: 3.80,
      sellingPrice: 5.99,
      taxPercentage: 5.0,
      discountPercentage: 0.0,
      currentStock: 4, // LOW STOCK ALERT DEMO
      minStockThreshold: 10,
    },
    {
      name: 'Tide Laundry Detergent Pods 42ct',
      sku: 'SKU-HSD-006',
      barcode: '037000930125',
      categoryId: catHousehold.id,
      brandId: brandPG.id,
      supplierId: supConsumer.id,
      unit: 'box',
      purchasePrice: 9.50,
      sellingPrice: 14.99,
      taxPercentage: 8.5,
      discountPercentage: 10.0,
      currentStock: 25,
      minStockThreshold: 5,
    },
    {
      name: 'Dove Beauty Bath Soap Bar 4x100g',
      sku: 'SKU-PCS-007',
      barcode: '011111010123',
      categoryId: catPersonal.id,
      brandId: brandUnilever.id,
      supplierId: supConsumer.id,
      unit: 'pack',
      purchasePrice: 3.00,
      sellingPrice: 4.99,
      taxPercentage: 8.5,
      discountPercentage: 0.0,
      currentStock: 60,
      minStockThreshold: 10,
    },
    {
      name: 'Colgate Total Toothpaste 150g',
      sku: 'SKU-PCS-008',
      barcode: '035000008124',
      categoryId: catPersonal.id,
      brandId: brandUnilever.id,
      supplierId: supConsumer.id,
      unit: 'tube',
      purchasePrice: 1.80,
      sellingPrice: 3.49,
      taxPercentage: 8.5,
      discountPercentage: 0.0,
      currentStock: 90,
      minStockThreshold: 15,
    },
    {
      name: 'Fresh Organic Bananas',
      sku: 'SKU-PRD-009',
      barcode: '4011',
      categoryId: catProduce.id,
      brandId: brandOrganic.id,
      supplierId: supGlobal.id,
      unit: 'kg',
      purchasePrice: 0.90,
      sellingPrice: 1.69,
      taxPercentage: 0.0,
      discountPercentage: 0.0,
      currentStock: 150,
      minStockThreshold: 25,
    },
    {
      name: 'Honeycrisp Apples Fresh',
      sku: 'SKU-PRD-010',
      barcode: '4128',
      categoryId: catProduce.id,
      brandId: brandOrganic.id,
      supplierId: supGlobal.id,
      unit: 'kg',
      purchasePrice: 1.80,
      sellingPrice: 3.29,
      taxPercentage: 0.0,
      discountPercentage: 0.0,
      currentStock: 3, // LOW STOCK DEMO
      minStockThreshold: 15,
    },
    {
      name: 'Doritos Nacho Cheese Chips 200g',
      sku: 'SKU-SNK-011',
      barcode: '028400064118',
      categoryId: catBakery.id,
      brandId: brandPepsi.id,
      supplierId: supGlobal.id,
      unit: 'pack',
      purchasePrice: 2.10,
      sellingPrice: 3.99,
      taxPercentage: 8.5,
      discountPercentage: 0.0,
      currentStock: 70,
      minStockThreshold: 12,
    },
    {
      name: 'Lipton Green Tea 100 Bags',
      sku: 'SKU-BEV-012',
      barcode: '041000001099',
      categoryId: catBeverages.id,
      brandId: brandUnilever.id,
      supplierId: supGlobal.id,
      unit: 'box',
      purchasePrice: 4.20,
      sellingPrice: 6.99,
      taxPercentage: 8.5,
      discountPercentage: 5.0,
      currentStock: 40,
      minStockThreshold: 8,
    },
    {
      name: 'Pantene Pro-V Shampoo 400ml',
      sku: 'SKU-PCS-013',
      barcode: '080878041019',
      categoryId: catPersonal.id,
      brandId: brandPG.id,
      supplierId: supConsumer.id,
      unit: 'bottle',
      purchasePrice: 3.90,
      sellingPrice: 6.49,
      taxPercentage: 8.5,
      discountPercentage: 0.0,
      currentStock: 35,
      minStockThreshold: 10,
    },
    {
      name: 'Bounty Paper Towel 6 Double Rolls',
      sku: 'SKU-HSD-014',
      barcode: '037000810151',
      categoryId: catHousehold.id,
      brandId: brandPG.id,
      supplierId: supConsumer.id,
      unit: 'pack',
      purchasePrice: 7.50,
      sellingPrice: 11.99,
      taxPercentage: 8.5,
      discountPercentage: 0.0,
      currentStock: 20,
      minStockThreshold: 5,
    },
    {
      name: 'KitKat Milk Chocolate Bar 4-Finger',
      sku: 'SKU-SNK-015',
      barcode: '034000002148',
      categoryId: catBakery.id,
      brandId: brandNestle.id,
      supplierId: supGlobal.id,
      unit: 'bar',
      purchasePrice: 0.60,
      sellingPrice: 1.25,
      taxPercentage: 8.5,
      discountPercentage: 0.0,
      currentStock: 200,
      minStockThreshold: 30,
    },
    {
      name: 'Tropicana 100% Orange Juice 1.75L',
      sku: 'SKU-BEV-016',
      barcode: '048500001021',
      categoryId: catBeverages.id,
      brandId: brandPepsi.id,
      supplierId: supGlobal.id,
      unit: 'carton',
      purchasePrice: 2.80,
      sellingPrice: 4.49,
      taxPercentage: 0.0,
      discountPercentage: 0.0,
      currentStock: 50,
      minStockThreshold: 10,
    },
    {
      name: 'Whole Grain Sliced Sandwich Bread',
      sku: 'SKU-BAK-017',
      barcode: '072250001055',
      categoryId: catBakery.id,
      brandId: brandOrganic.id,
      supplierId: supGlobal.id,
      unit: 'loaf',
      purchasePrice: 1.50,
      sellingPrice: 2.99,
      taxPercentage: 0.0,
      discountPercentage: 0.0,
      currentStock: 2, // LOW STOCK DEMO
      minStockThreshold: 10,
    },
    {
      name: 'Cheddar Cheese Block 400g',
      sku: 'SKU-DRY-018',
      barcode: '021000001099',
      categoryId: catDairy.id,
      brandId: brandOrganic.id,
      supplierId: supGlobal.id,
      unit: 'block',
      purchasePrice: 3.10,
      sellingPrice: 4.99,
      taxPercentage: 5.0,
      discountPercentage: 0.0,
      currentStock: 28,
      minStockThreshold: 6,
    },
    {
      name: 'Lysol Disinfectant Spray 500ml',
      sku: 'SKU-HSD-019',
      barcode: '019200001088',
      categoryId: catHousehold.id,
      brandId: brandUnilever.id,
      supplierId: supConsumer.id,
      unit: 'can',
      purchasePrice: 4.00,
      sellingPrice: 6.99,
      taxPercentage: 8.5,
      discountPercentage: 0.0,
      currentStock: 45,
      minStockThreshold: 10,
    },
    {
      name: 'Gillette Mach3 Razor Cartridges 4ct',
      sku: 'SKU-PCS-020',
      barcode: '047400001077',
      categoryId: catPersonal.id,
      brandId: brandPG.id,
      supplierId: supConsumer.id,
      unit: 'pack',
      purchasePrice: 8.00,
      sellingPrice: 13.49,
      taxPercentage: 8.5,
      discountPercentage: 5.0,
      currentStock: 18,
      minStockThreshold: 5,
    },
  ];

  const createdProducts = [];
  for (const prod of productsData) {
    const p = await prisma.product.create({ data: prod });
    createdProducts.push(p);

    // Initial stock-in transaction
    await prisma.inventoryTransaction.create({
      data: {
        productId: p.id,
        type: 'STOCK_IN',
        quantity: p.currentStock,
        referenceNote: 'Initial stock setup',
        userId: admin.id,
      },
    });
  }

  console.log(`✅ Created ${createdProducts.length} products with initial inventory transactions`);

  // 9. Sample Completed Invoice
  const sampleProduct1 = createdProducts[0]; // Coffee
  const sampleProduct2 = createdProducts[1]; // Coke

  const qty1 = 2;
  const price1 = sampleProduct1.sellingPrice;
  const line1Total = qty1 * price1;
  const tax1 = line1Total * (sampleProduct1.taxPercentage / 100);

  const qty2 = 3;
  const price2 = sampleProduct2.sellingPrice;
  const line2Total = qty2 * price2;
  const tax2 = line2Total * (sampleProduct2.taxPercentage / 100);

  const subtotal = line1Total + line2Total;
  const taxTotal = tax1 + tax2;
  const discountTotal = 0.50;
  const grandTotal = subtotal + taxTotal - discountTotal;

  const sampleInvoice = await prisma.invoice.create({
    data: {
      invoiceNumber: 'INV-20260812-0001',
      customerId: cust1.id,
      cashierId: cashier.id,
      subtotal: Math.round(subtotal * 100) / 100,
      taxTotal: Math.round(taxTotal * 100) / 100,
      discountTotal,
      grandTotal: Math.round(grandTotal * 100) / 100,
      paymentMethod: 'CASH',
      paymentStatus: 'PAID',
      amountPaid: 30.00,
      changeReturned: Math.round((30.00 - grandTotal) * 100) / 100,
      status: 'COMPLETED',
      notes: 'Sample billing transaction for demo',
      items: {
        create: [
          {
            productId: sampleProduct1.id,
            quantity: qty1,
            unitPrice: price1,
            discountAmount: 0.0,
            taxAmount: Math.round(tax1 * 100) / 100,
            lineTotal: Math.round(line1Total * 100) / 100,
          },
          {
            productId: sampleProduct2.id,
            quantity: qty2,
            unitPrice: price2,
            discountAmount: 0.50,
            taxAmount: Math.round(tax2 * 100) / 100,
            lineTotal: Math.round(line2Total * 100) / 100,
          },
        ],
      },
    },
  });

  // Record audit log
  await prisma.auditLog.create({
    data: {
      userId: cashier.id,
      action: 'CREATE_INVOICE',
      entity: 'Invoice',
      entityId: sampleInvoice.id,
      details: `Created invoice ${sampleInvoice.invoiceNumber} for $${sampleInvoice.grandTotal}`,
      ipAddress: '127.0.0.1',
    },
  });

  console.log('✅ Sample invoice created:', sampleInvoice.invoiceNumber);
  console.log('🎉 Database seeding finished successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
