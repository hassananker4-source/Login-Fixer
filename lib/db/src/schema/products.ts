import { pgTable, text, timestamp, real, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const productStatusEnum = pgEnum("product_status", ["available", "rented", "maintenance"]);

export const productsTable = pgTable("products", {
  id: text("id").primaryKey(),
  storeId: text("store_id").notNull(),
  categoryId: text("category_id").notNull(),
  name: text("name").notNull(),
  price: real("price").notNull().default(0),
  rentalPrice: real("rental_price").notNull().default(0),
  sizes: text("sizes").array().notNull().default([]),
  description: text("description").notNull().default(""),
  images: text("images").array().notNull().default([]),
  status: productStatusEnum("status").notNull().default("available"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertProductSchema = createInsertSchema(productsTable).omit({ createdAt: true, updatedAt: true });
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof productsTable.$inferSelect;
