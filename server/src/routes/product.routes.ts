import { Router } from 'express';
import {
  getProducts,
  getProductByBarcode,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  exportProductsCSV,
  importProductsCSV,
} from '../controllers/product.controller.js';
import { authenticateToken, requireAdmin, requireCashierOrAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticateToken, requireCashierOrAdmin, getProducts);
router.get('/barcode/:barcode', authenticateToken, requireCashierOrAdmin, getProductByBarcode);
router.get('/export-csv', authenticateToken, requireAdmin, exportProductsCSV);
router.post('/import-csv', authenticateToken, requireAdmin, importProductsCSV);
router.get('/:id', authenticateToken, requireCashierOrAdmin, getProductById);
router.post('/', authenticateToken, requireAdmin, createProduct);
router.put('/:id', authenticateToken, requireAdmin, updateProduct);
router.delete('/:id', authenticateToken, requireAdmin, deleteProduct);

export default router;
