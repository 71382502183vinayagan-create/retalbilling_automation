import { Router } from 'express';
import {
  createInvoice,
  getInvoices,
  getInvoiceById,
  downloadInvoicePDF,
} from '../controllers/invoice.controller.js';
import { authenticateToken, requireCashierOrAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticateToken, requireCashierOrAdmin, getInvoices);
router.post('/', authenticateToken, requireCashierOrAdmin, createInvoice);
router.get('/:id', authenticateToken, requireCashierOrAdmin, getInvoiceById);
router.get('/:id/pdf', authenticateToken, requireCashierOrAdmin, downloadInvoicePDF);

export default router;
