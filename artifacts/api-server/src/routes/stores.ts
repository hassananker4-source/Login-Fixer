import { Router } from "express";
import { db, storesTable } from "@workspace/db";
import { eq, ilike, and, SQL } from "drizzle-orm";
import { z } from "zod";
import { randomUUID } from "crypto";

const router = Router();

const createStoreSchema = z.object({
  name: z.string().min(1),
  location: z.string().min(1),
  contactEmail: z.string().email(),
  status: z.enum(["active", "inactive"]).optional().default("active"),
});

const updateStoreSchema = z.object({
  name: z.string().min(1).optional(),
  location: z.string().min(1).optional(),
  contactEmail: z.string().email().optional(),
  status: z.enum(["active", "inactive"]).optional(),
});

const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().default(20),
  status: z.enum(["active", "inactive"]).optional(),
  search: z.string().optional(),
});

function mapStore(s: typeof storesTable.$inferSelect) {
  return {
    id: s.id,
    name: s.name,
    location: s.location,
    contactEmail: s.contactEmail,
    status: s.status,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  };
}

router.get("/stores", async (req, res) => {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query", message: parsed.error.message });
    return;
  }
  const { page, limit, status, search } = parsed.data;

  const conditions: SQL[] = [];
  if (status) conditions.push(eq(storesTable.status, status));
  if (search) conditions.push(ilike(storesTable.name, `%${search}%`));

  const query = db.select().from(storesTable);
  const rows = conditions.length
    ? await query.where(and(...conditions))
    : await query;

  const total = rows.length;
  const offset = (page - 1) * limit;
  const data = rows.slice(offset, offset + limit).map(mapStore);

  res.json({ data, total, page, limit });
});

router.post("/stores", async (req, res) => {
  const parsed = createStoreSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", message: parsed.error.message });
    return;
  }

  const now = new Date();
  const store = {
    id: randomUUID(),
    ...parsed.data,
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(storesTable).values(store);
  res.status(201).json(mapStore(store));
});

router.get("/stores/:storeId", async (req, res) => {
  const { storeId } = req.params;
  const rows = await db.select().from(storesTable).where(eq(storesTable.id, storeId)).limit(1);
  if (!rows[0]) {
    res.status(404).json({ error: "Not Found", message: "Store not found" });
    return;
  }
  res.json(mapStore(rows[0]));
});

router.put("/stores/:storeId", async (req, res) => {
  const { storeId } = req.params;
  const parsed = updateStoreSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", message: parsed.error.message });
    return;
  }

  await db.update(storesTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(storesTable.id, storeId));

  const rows = await db.select().from(storesTable).where(eq(storesTable.id, storeId)).limit(1);
  if (!rows[0]) {
    res.status(404).json({ error: "Not Found", message: "Store not found" });
    return;
  }
  res.json(mapStore(rows[0]));
});

router.delete("/stores/:storeId", async (req, res) => {
  const { storeId } = req.params;
  await db.delete(storesTable).where(eq(storesTable.id, storeId));
  res.json({ message: "Store deleted successfully" });
});

router.patch("/stores/:storeId/status", async (req, res) => {
  const { storeId } = req.params;
  const parsed = z.object({ status: z.enum(["active", "inactive"]) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", message: parsed.error.message });
    return;
  }

  await db.update(storesTable)
    .set({ status: parsed.data.status, updatedAt: new Date() })
    .where(eq(storesTable.id, storeId));

  const rows = await db.select().from(storesTable).where(eq(storesTable.id, storeId)).limit(1);
  if (!rows[0]) {
    res.status(404).json({ error: "Not Found", message: "Store not found" });
    return;
  }
  res.json(mapStore(rows[0]));
});

export default router;
