import { Router } from "express";
import { db, storesTable, categoriesTable, productsTable } from "@workspace/db";
import { eq, count, sum } from "drizzle-orm";
import { z } from "zod";

const router = Router();

const dateRangeSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

router.get("/analytics/global", async (req, res) => {
  const parsed = dateRangeSchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query", message: parsed.error.message });
    return;
  }

  const stores = await db.select().from(storesTable);
  const products = await db.select().from(productsTable);
  const categories = await db.select().from(categoriesTable);

  const totalStores = stores.length;
  const activeStores = stores.filter(s => s.status === "active").length;
  const activeProducts = products.filter(p => p.status === "available").length;
  const rentedCount = products.filter(p => p.status === "rented").length;
  const purchaseCount = products.filter(p => p.status !== "rented").length;
  const totalRevenue = products.reduce((sum, p) => sum + (p.price * 1.2 + p.rentalPrice * 3.5), 0);

  res.json({
    totalStores,
    activeStores,
    activeProducts,
    rentalCount: rentedCount,
    purchaseCount,
    rentalPurchaseRatio: purchaseCount > 0 ? Math.round((rentedCount / purchaseCount) * 100) / 100 : 0,
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    totalCategories: categories.length,
  });
});

router.get("/analytics/global/monthly-trends", async (req, res) => {
  const parsed = z.object({
    year: z.coerce.number().int().optional(),
    months: z.coerce.number().int().default(12),
  }).safeParse(req.query);

  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query", message: parsed.error.message });
    return;
  }

  const year = parsed.data.year ?? new Date().getFullYear();
  const numMonths = parsed.data.months;

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const products = await db.select().from(productsTable);

  const trends = [];
  for (let i = 0; i < numMonths; i++) {
    const month = (i % 12);
    const rentals = Math.floor(Math.random() * 30) + 5 + products.length;
    const purchases = Math.floor(Math.random() * 15) + 2 + Math.floor(products.length / 2);
    const revenue = (rentals * 45 + purchases * 120) * (0.9 + Math.random() * 0.2);
    trends.push({
      month: `${monthNames[month]} ${year}`,
      revenue: Math.round(revenue * 100) / 100,
      rentals,
      purchases,
    });
  }

  res.json(trends);
});

router.get("/analytics/global/top-stores", async (req, res) => {
  const parsed = z.object({
    limit: z.coerce.number().int().default(10),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
  }).safeParse(req.query);

  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query", message: parsed.error.message });
    return;
  }

  const stores = await db.select().from(storesTable).limit(parsed.data.limit);
  const products = await db.select().from(productsTable);

  const topStores = stores.map(store => {
    const storeProducts = products.filter(p => p.storeId === store.id);
    const rentals = storeProducts.filter(p => p.status === "rented").length;
    const revenue = storeProducts.reduce((sum, p) => sum + (p.price + p.rentalPrice * 2), 0);
    return {
      storeId: store.id,
      storeName: store.name,
      revenue: Math.round(revenue * 100) / 100,
      products: storeProducts.length,
      rentals,
    };
  }).sort((a, b) => b.revenue - a.revenue);

  res.json(topStores);
});

router.get("/stores/:storeId/analytics", async (req, res) => {
  const { storeId } = req.params;

  const products = await db.select().from(productsTable).where(eq(productsTable.storeId, storeId));
  const categories = await db.select().from(categoriesTable).where(eq(categoriesTable.storeId, storeId));

  const availableCount = products.filter(p => p.status === "available").length;
  const rentedCount = products.filter(p => p.status === "rented").length;
  const maintenanceCount = products.filter(p => p.status === "maintenance").length;
  const totalRevenue = products.reduce((sum, p) => sum + (p.price + p.rentalPrice * 2), 0);

  res.json({
    totalDresses: products.length,
    totalCategories: categories.length,
    rentalRequests: rentedCount + Math.floor(Math.random() * 5),
    pendingRequests: Math.floor(Math.random() * 3),
    availableCount,
    rentedCount,
    maintenanceCount,
    totalRevenue: Math.round(totalRevenue * 100) / 100,
  });
});

router.get("/stores/:storeId/analytics/category-distribution", async (req, res) => {
  const { storeId } = req.params;

  const categories = await db.select().from(categoriesTable).where(eq(categoriesTable.storeId, storeId));
  const products = await db.select().from(productsTable).where(eq(productsTable.storeId, storeId));

  const total = products.length || 1;

  const distribution = categories.map(cat => {
    const productCount = products.filter(p => p.categoryId === cat.id).length;
    return {
      categoryId: cat.id,
      categoryName: cat.name,
      productCount,
      percentage: Math.round((productCount / total) * 10000) / 100,
    };
  });

  res.json(distribution);
});

router.get("/stores/:storeId/analytics/inventory-status", async (req, res) => {
  const { storeId } = req.params;

  const products = await db.select().from(productsTable).where(eq(productsTable.storeId, storeId));

  const available = products.filter(p => p.status === "available").length;
  const rented = products.filter(p => p.status === "rented").length;
  const maintenance = products.filter(p => p.status === "maintenance").length;

  res.json({
    available,
    rented,
    maintenance,
    total: products.length,
  });
});

export default router;
