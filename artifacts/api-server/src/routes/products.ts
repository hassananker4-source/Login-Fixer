import { Router } from "express";
import { db, productsTable } from "@workspace/db";
import { eq, and, ilike, SQL } from "drizzle-orm";
import { z } from "zod";
import { randomUUID } from "crypto";

const router = Router();

const createSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(1),
  price: z.number().nonnegative(),
  rentalPrice: z.number().nonnegative(),
  sizes: z.array(z.string()).default([]),
  description: z.string().default(""),
  images: z.array(z.string()).default([]),
  status: z.enum(["available", "rented", "maintenance"]).default("available"),
});

const updateSchema = z.object({
  categoryId: z.string().min(1).optional(),
  name: z.string().min(1).optional(),
  price: z.number().nonnegative().optional(),
  rentalPrice: z.number().nonnegative().optional(),
  sizes: z.array(z.string()).optional(),
  description: z.string().optional(),
  images: z.array(z.string()).optional(),
  status: z.enum(["available", "rented", "maintenance"]).optional(),
});

const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().default(20),
  categoryId: z.string().optional(),
  status: z.enum(["available", "rented", "maintenance"]).optional(),
  search: z.string().optional(),
});

function mapProduct(p: typeof productsTable.$inferSelect) {
  return {
    id: p.id,
    storeId: p.storeId,
    categoryId: p.categoryId,
    name: p.name,
    price: p.price,
    rentalPrice: p.rentalPrice,
    sizes: p.sizes,
    description: p.description,
    images: p.images,
    status: p.status,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

router.get("/stores/:storeId/products", async (req, res) => {
  const { storeId } = req.params;
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query", message: parsed.error.message });
    return;
  }
  const { page, limit, categoryId, status, search } = parsed.data;

  const conditions: SQL[] = [eq(productsTable.storeId, storeId)];
  if (categoryId) conditions.push(eq(productsTable.categoryId, categoryId));
  if (status) conditions.push(eq(productsTable.status, status));
  if (search) conditions.push(ilike(productsTable.name, `%${search}%`));

  const rows = await db.select().from(productsTable).where(and(...conditions));

  const total = rows.length;
  const offset = (page - 1) * limit;
  const data = rows.slice(offset, offset + limit).map(mapProduct);

  res.json({ data, total, page, limit });
});

router.post("/stores/:storeId/products", async (req, res) => {
  const { storeId } = req.params;
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", message: parsed.error.message });
    return;
  }

  const now = new Date();
  const product = {
    id: randomUUID(),
    storeId,
    ...parsed.data,
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(productsTable).values(product);
  res.status(201).json(mapProduct(product));
});

router.get("/stores/:storeId/products/:productId", async (req, res) => {
  const { storeId, productId } = req.params;
  const rows = await db.select().from(productsTable)
    .where(and(eq(productsTable.id, productId), eq(productsTable.storeId, storeId)))
    .limit(1);
  if (!rows[0]) {
    res.status(404).json({ error: "Not Found", message: "Product not found" });
    return;
  }
  res.json(mapProduct(rows[0]));
});

router.put("/stores/:storeId/products/:productId", async (req, res) => {
  const { storeId, productId } = req.params;
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", message: parsed.error.message });
    return;
  }

  await db.update(productsTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(and(eq(productsTable.id, productId), eq(productsTable.storeId, storeId)));

  const rows = await db.select().from(productsTable)
    .where(and(eq(productsTable.id, productId), eq(productsTable.storeId, storeId)))
    .limit(1);
  if (!rows[0]) {
    res.status(404).json({ error: "Not Found", message: "Product not found" });
    return;
  }
  res.json(mapProduct(rows[0]));
});

router.delete("/stores/:storeId/products/:productId", async (req, res) => {
  const { storeId, productId } = req.params;
  await db.delete(productsTable)
    .where(and(eq(productsTable.id, productId), eq(productsTable.storeId, storeId)));
  res.json({ message: "Product deleted successfully" });
});

router.patch("/stores/:storeId/products/:productId/status", async (req, res) => {
  const { storeId, productId } = req.params;
  const parsed = z.object({ status: z.enum(["available", "rented", "maintenance"]) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", message: parsed.error.message });
    return;
  }

  await db.update(productsTable)
    .set({ status: parsed.data.status, updatedAt: new Date() })
    .where(and(eq(productsTable.id, productId), eq(productsTable.storeId, storeId)));

  const rows = await db.select().from(productsTable)
    .where(and(eq(productsTable.id, productId), eq(productsTable.storeId, storeId)))
    .limit(1);
  if (!rows[0]) {
    res.status(404).json({ error: "Not Found", message: "Product not found" });
    return;
  }
  res.json(mapProduct(rows[0]));
});

export default router;
