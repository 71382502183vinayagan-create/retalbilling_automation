import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

let adminToken = '';
let cashierToken = '';

describe('API Integration Tests', () => {
  it('should login as admin and cashier successfully', async () => {
    const adminRes = await request(app).post('/api/auth/login').send({
      username: 'admin',
      password: 'admin123',
    });

    expect(adminRes.status).toBe(200);
    expect(adminRes.body.token).toBeDefined();
    adminToken = adminRes.body.token;

    const cashierRes = await request(app).post('/api/auth/login').send({
      username: 'cashier',
      password: 'cashier123',
    });

    expect(cashierRes.status).toBe(200);
    expect(cashierRes.body.token).toBeDefined();
    cashierToken = cashierRes.body.token;
  });

  it('should enforce Role-Based Access Control on Admin routes', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${cashierToken}`);
    expect(res.status).toBe(403);
  });

  it('should allow Admin to fetch user list', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('should prevent creating a product with duplicate SKU or Barcode', async () => {
    const newProduct = {
      name: 'Duplicate Test Product',
      sku: 'SKU-COF-001', // Already existing in seed data
      barcode: '999888777666',
      sellingPrice: 10.0,
      purchasePrice: 5.0,
    };

    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(newProduct);

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('SKU already exists');
  });

  it('should fetch products and allow barcode lookup', async () => {
    const productsRes = await request(app)
      .get('/api/products')
      .set('Authorization', `Bearer ${cashierToken}`);

    expect(productsRes.status).toBe(200);
    expect(productsRes.body.length).toBeGreaterThan(0);

    const firstProduct = productsRes.body[0];
    const barcodeRes = await request(app)
      .get(`/api/products/barcode/${firstProduct.barcode}`)
      .set('Authorization', `Bearer ${cashierToken}`);

    expect(barcodeRes.status).toBe(200);
    expect(barcodeRes.body.id).toBe(firstProduct.id);
  });
});
