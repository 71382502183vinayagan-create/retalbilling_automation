import { Router } from 'express';
import {
  getInventoryOverview,
  getLowStockAlerts,
  getInventoryTransactions,
  adjustInventoryStock,
} from '../controllers/inventory.controller.js';
import { authenticateToken, requireAdmin, requireCashierOrAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticateToken, requireCashierOrAdmin, getInventoryOverview);
router.get('/low-stock', authenticateToken, requireCashierOrAdmin, getLowStockAlerts);
router.get('/transactions', authenticateToken, requireCashierOrAdmin, getInventoryTransactions);
router.post('/adjust', authenticateToken, requireAdmin, adjustInventoryStock);

export default router;
