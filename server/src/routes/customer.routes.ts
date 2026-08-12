import { Router } from 'express';
import { getCustomers, createCustomer, updateCustomer } from '../controllers/customer.controller.js';
import { authenticateToken, requireCashierOrAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticateToken, requireCashierOrAdmin, getCustomers);
router.post('/', authenticateToken, requireCashierOrAdmin, createCustomer);
router.put('/:id', authenticateToken, requireCashierOrAdmin, updateCustomer);

export default router;
