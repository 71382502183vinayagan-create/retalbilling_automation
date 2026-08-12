import { Router } from 'express';
import { getStoreSettings, updateStoreSettings } from '../controllers/settings.controller.js';
import { authenticateToken, requireAdmin, requireCashierOrAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticateToken, requireCashierOrAdmin, getStoreSettings);
router.put('/', authenticateToken, requireAdmin, updateStoreSettings);

export default router;
