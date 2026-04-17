import { Router } from "express";
import { db, categoriesTable } from "@workspace/db";
import { eq, and, asc, desc } from "drizzle-orm";
import { z } from "zod";
import { randomUUID } from "crypto";

const router = Router({ mergeParams: true });

const createSchema = z.object({
  name: z.string().min(1),
  description: z.string().default(""),
  icon: z.string().default(""),
  sortOrder: z.number().int().default(0),
});

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  icon: z.string().optional(),
  sortOrder: z.number().int().optional(),
});

const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().default(50),
  sortOrder: z.enum(["asc", "desc"]).optional().default("asc"),
});

function mapCategory(c: typeof categoriesTable.$inferSelect) {
  return {
    id: c.id,
    storeId: c.storeId,
    name: c.name,
    description: c.description,
    icon: c.icon,
    sortOrder: c.sortOrder,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

router.get("/stores/:storeId/categories", async (req, res) => {
  const { storeId } = req.params;
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query", message: parsed.error.message });
    return;
  }
  const { page, limit, sortOrder } = parsed.data;

  const orderFn = sortOrder === "desc" ? desc : asc;
  const rows = await db.select().from(categoriesTable)
    .where(eq(categoriesTable.storeId, storeId))
    .orderBy(orderFn(categoriesTable.sortOrder));

  const total = rows.length;
  const offset = (page - 1) * limit;
  const data = rows.slice(offset, offset + limit).map(mapCategory);

  res.json({ data, total, page, limit });
});

router.post("/stores/:storeId/categories", async (req, res) => {
  const { storeId } = req.params;
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", message: parsed.error.message });
    return;
  }

  const now = new Date();
  const category = {
    id: randomUUID(),
    storeId,
    ...parsed.data,
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(categoriesTable).values(category);
  res.status(201).json(mapCategory(category));
});

router.get("/stores/:storeId/categories/:categoryId", async (req, res) => {
  const { storeId, categoryId } = req.params;
  const rows = await db.select().from(categoriesTable)
    .where(and(eq(categoriesTable.id, categoryId), eq(categoriesTable.storeId, storeId)))
    .limit(1);
  if (!rows[0]) {
    res.status(404).json({ error: "Not Found", message: "Category not found" });
    return;
  }
  res.json(mapCategory(rows[0]));
});

router.put("/stores/:storeId/categories/:categoryId", async (req, res) => {
  const { storeId, categoryId } = req.params;
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", message: parsed.error.message });
    return;
  }

  await db.update(categoriesTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(and(eq(categoriesTable.id, categoryId), eq(categoriesTable.storeId, storeId)));

  const rows = await db.select().from(categoriesTable)
    .where(and(eq(categoriesTable.id, categoryId), eq(categoriesTable.storeId, storeId)))
    .limit(1);
  if (!rows[0]) {
    res.status(404).json({ error: "Not Found", message: "Category not found" });
    return;
  }
  res.json(mapCategory(rows[0]));
});

router.delete("/stores/:storeId/categories/:categoryId", async (req, res) => {
  const { storeId, categoryId } = req.params;
  await db.delete(categoriesTable)
    .where(and(eq(categoriesTable.id, categoryId), eq(categoriesTable.storeId, storeId)));
  res.json({ message: "Category deleted successfully" });
});

export default router;
