import { pgTable, text, numeric, boolean, timestamp, jsonb, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const vegTypeEnum = pgEnum("veg_type", ["veg", "non-veg"]);

export const menuItemsTable = pgTable("menu_items", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  description: text("description"),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  category: text("category").notNull(),
  isVeg: boolean("is_veg").notNull().default(false),
  vegType: vegTypeEnum("veg_type").notNull().default("non-veg"),
  image: text("image"),
  rating: numeric("rating", { precision: 3, scale: 1 }).default("4.0"),
  addons: jsonb("addons").default("[]"),
  variants: jsonb("variants").default("[]"),
  isAvailable: boolean("is_available").notNull().default(true),
  isFeatured: boolean("is_featured").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMenuItemSchema = createInsertSchema(menuItemsTable).omit({ id: true, createdAt: true });
export type InsertMenuItem = z.infer<typeof insertMenuItemSchema>;
export type MenuItem = typeof menuItemsTable.$inferSelect;
