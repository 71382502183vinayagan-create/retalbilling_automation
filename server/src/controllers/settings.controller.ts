import { Response } from 'express';
import { prisma } from '../utils/prisma.js';
import { AuthRequest } from '../middleware/auth.js';
import { createAuditLog } from '../middleware/audit.js';

export async function getStoreSettings(req: AuthRequest, res: Response) {
  try {
    let settings = await prisma.storeSettings.findFirst();
    if (!settings) {
      settings = await prisma.storeSettings.create({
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
    }
    return res.json(settings);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch store settings' });
  }
}

export async function updateStoreSettings(req: AuthRequest, res: Response) {
  try {
    const existing = await prisma.storeSettings.findFirst();
    let updated;

    if (existing) {
      updated = await prisma.storeSettings.update({
        where: { id: existing.id },
        data: req.body,
      });
    } else {
      updated = await prisma.storeSettings.create({
        data: req.body,
      });
    }

    await createAuditLog(req.user?.id, 'UPDATE_SETTINGS', 'StoreSettings', updated.id, 'Updated store settings configuration', req.ip);

    return res.json(updated);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to update store settings' });
  }
}
