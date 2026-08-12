import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma.js';
import { AuthRequest } from '../middleware/auth.js';

const customerSchema = z.object({
  name: z.string().min(2, 'Customer name is required'),
  phone: z.string().min(3, 'Phone number is required'),
  email: z.string().email().optional().or(z.literal('')),
  address: z.string().optional().or(z.literal('')),
});

export async function getCustomers(req: AuthRequest, res: Response) {
  try {
    const { search } = req.query;

    const where: any = {};
    if (search) {
      const q = String(search).trim();
      where.OR = [
        { name: { contains: q } },
        { phone: { contains: q } },
        { email: { contains: q } },
      ];
    }

    const customers = await prisma.customer.findMany({
      where,
      include: {
        _count: { select: { invoices: true } },
      },
      orderBy: { name: 'asc' },
    });

    return res.json(customers);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch customers' });
  }
}

export async function createCustomer(req: AuthRequest, res: Response) {
  try {
    const data = customerSchema.parse(req.body);

    const existing = await prisma.customer.findUnique({
      where: { phone: data.phone.trim() },
    });

    if (existing) {
      return res.status(400).json({ error: 'Customer with this phone number already exists' });
    }

    const customer = await prisma.customer.create({
      data: {
        name: data.name.trim(),
        phone: data.phone.trim(),
        email: data.email || null,
        address: data.address || null,
      },
    });

    return res.status(201).json(customer);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    return res.status(500).json({ error: 'Failed to create customer' });
  }
}

export async function updateCustomer(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const data = customerSchema.partial().parse(req.body);

    const customer = await prisma.customer.update({
      where: { id },
      data,
    });

    return res.json(customer);
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to update customer' });
  }
}
