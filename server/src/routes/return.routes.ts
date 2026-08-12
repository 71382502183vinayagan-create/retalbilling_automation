import { Router } from 'express';
import { processReturn, getReturns } from '../controllers/return.controller.js';
import { authenticateToken, requireCashierOrAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticateToken, requireCashierOrAdmin, getReturns);
router.post('/', authenticateToken, requireCashierOrAdmin, processReturn);

export default router;
