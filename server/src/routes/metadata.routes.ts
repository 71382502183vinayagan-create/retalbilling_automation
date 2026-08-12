import { Router } from 'express';
import {
  getCategories, createCategory, updateCategory, deleteCategory,
  getBrands, createBrand,
  getSuppliers, createSupplier, updateSupplier
} from '../controllers/metadata.controller.js';
import { authenticateToken, requireAdmin, requireCashierOrAdmin } from '../middleware/auth.js';

const router = Router();

// Categories
router.get('/categories', authenticateToken, requireCashierOrAdmin, getCategories);
router.post('/categories', authenticateToken, requireAdmin, createCategory);
router.put('/categories/:id', authenticateToken, requireAdmin, updateCategory);
router.delete('/categories/:id', authenticateToken, requireAdmin, deleteCategory);

// Brands
router.get('/brands', authenticateToken, requireCashierOrAdmin, getBrands);
router.post('/brands', authenticateToken, requireAdmin, createBrand);

// Suppliers
router.get('/suppliers', authenticateToken, requireCashierOrAdmin, getSuppliers);
router.post('/suppliers', authenticateToken, requireAdmin, createSupplier);
router.put('/suppliers/:id', authenticateToken, requireAdmin, updateSupplier);

export default router;
