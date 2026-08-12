import { Router } from 'express';
import {
  getDashboardMetrics,
  getSalesReport,
  getCategoryProductSalesReport,
  getPaymentMethodReport,
  getAuditLogs,
} from '../controllers/report.controller.js';
import { authenticateToken, requireAdmin, requireCashierOrAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/dashboard', authenticateToken, requireCashierOrAdmin, getDashboardMetrics);
router.get('/sales', authenticateToken, requireAdmin, getSalesReport);
router.get('/breakdown', authenticateToken, requireAdmin, getCategoryProductSalesReport);
router.get('/payments', authenticateToken, requireAdmin, getPaymentMethodReport);
router.get('/audit-logs', authenticateToken, requireAdmin, getAuditLogs);

export default router;
