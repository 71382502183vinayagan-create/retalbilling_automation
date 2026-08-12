import { Response } from 'express';
import { prisma } from '../utils/prisma.js';
import { AuthRequest } from '../middleware/auth.js';

// Categories
export async function getCategories(req: AuthRequest, res: Response) {
  const categories = await prisma.category.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: { name: 'asc' },
  });
  return res.json(categories);
}

export async function createCategory(req: AuthRequest, res: Response) {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Category name is required' });
  const category = await prisma.category.create({ data: { name: name.trim(), description } });
  return res.status(201).json(category);
}

export async function updateCategory(req: AuthRequest, res: Response) {
  const { id } = req.params;
  const { name, description } = req.body;
  const category = await prisma.category.update({
    where: { id },
    data: { name: name?.trim(), description },
  });
  return res.json(category);
}

export async function deleteCategory(req: AuthRequest, res: Response) {
  const { id } = req.params;
  await prisma.category.delete({ where: { id } });
  return res.json({ message: 'Category deleted' });
}

// Brands
export async function getBrands(req: AuthRequest, res: Response) {
  const brands = await prisma.brand.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: { name: 'asc' },
  });
  return res.json(brands);
}

export async function createBrand(req: AuthRequest, res: Response) {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Brand name is required' });
  const brand = await prisma.brand.create({ data: { name: name.trim(), description } });
  return res.status(201).json(brand);
}

// Suppliers
export async function getSuppliers(req: AuthRequest, res: Response) {
  const suppliers = await prisma.supplier.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: { name: 'asc' },
  });
  return res.json(suppliers);
}

export async function createSupplier(req: AuthRequest, res: Response) {
  const { name, phone, email, address, company } = req.body;
  if (!name) return res.status(400).json({ error: 'Supplier name is required' });
  const supplier = await prisma.supplier.create({
    data: { name: name.trim(), phone, email, address, company },
  });
  return res.status(201).json(supplier);
}

export async function updateSupplier(req: AuthRequest, res: Response) {
  const { id } = req.params;
  const supplier = await prisma.supplier.update({
    where: { id },
    data: req.body,
  });
  return res.json(supplier);
}
