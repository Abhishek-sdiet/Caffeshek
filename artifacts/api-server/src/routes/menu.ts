import { Router, type IRouter, type Request } from "express";
import { db, menuItemsTable } from "@workspace/db";
import { eq, ilike, and } from "drizzle-orm";
import {
  CreateMenuItemBody,
  UpdateMenuItemBody,
} from "@workspace/api-zod";
import { requireAuth, requireRole } from "../lib/auth";

const router: IRouter = Router();

function formatItem(item: typeof menuItemsTable.$inferSelect) {
  return {
    id: item.id,
    name: item.name,
    description: item.description,
    price: parseFloat(item.price as string),
    category: item.category,
    isVeg: item.isVeg,
    vegType: item.vegType,
    image: item.image,
    rating: item.rating ? parseFloat(item.rating as string) : 4.0,
    addons: (item.addons as object[]) ?? [],
    variants: (item.variants as object[]) ?? [],
    isAvailable: item.isAvailable,
    isFeatured: item.isFeatured,
  };
}

router.get("/menu", async (req, res): Promise<void> => {
  const { category, search } = req.query as { category?: string; search?: string };

  const conditions = [];
  if (category) conditions.push(eq(menuItemsTable.category, category));
  if (search) conditions.push(ilike(menuItemsTable.name, `%${search}%`));

  const items = conditions.length > 0
    ? await db.select().from(menuItemsTable).where(and(...conditions))
    : await db.select().from(menuItemsTable);

  res.json(items.map(formatItem));
});

router.get("/menu/categories", async (_req, res): Promise<void> => {
  const items = await db.select({ category: menuItemsTable.category }).from(menuItemsTable);
  const cats = [...new Set(items.map(i => i.category))];
  res.json(cats);
});

router.get("/menu/featured", async (_req, res): Promise<void> => {
  const items = await db.select().from(menuItemsTable).where(eq(menuItemsTable.isFeatured, true));
  res.json(items.map(formatItem));
});

router.post("/menu", requireAuth, requireRole("admin", "kitchen", "staff"), async (req, res): Promise<void> => {
  const parsed = CreateMenuItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;
  const [item] = await db.insert(menuItemsTable).values({
    name: data.name,
    description: data.description ?? null,
    price: String(data.price),
    category: data.category,
    isVeg: data.isVeg,
    vegType: data.vegType ?? (data.isVeg ? "veg" : "non-veg"),
    image: data.image ?? null,
    addons: (data.addons ?? []) as object,
    variants: (data.variants ?? []) as object,
    isFeatured: data.isFeatured ?? false,
  }).returning();
  res.status(201).json(formatItem(item));
});

router.get("/menu/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const [item] = await db.select().from(menuItemsTable).where(eq(menuItemsTable.id, id));
  if (!item) {
    res.status(404).json({ error: "Menu item not found" });
    return;
  }
  res.json(formatItem(item));
});

router.patch("/menu/:id", requireAuth, requireRole("admin", "kitchen", "staff"), async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = UpdateMenuItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;
  const updateValues: Record<string, unknown> = {};
  if (data.name !== undefined) updateValues.name = data.name;
  if (data.description !== undefined) updateValues.description = data.description;
  if (data.price !== undefined) updateValues.price = String(data.price);
  if (data.category !== undefined) updateValues.category = data.category;
  if (data.isVeg !== undefined) updateValues.isVeg = data.isVeg;
  if (data.vegType !== undefined) updateValues.vegType = data.vegType;
  if (data.isVeg !== undefined && data.vegType === undefined) updateValues.vegType = data.isVeg ? "veg" : "non-veg";
  if (data.image !== undefined) updateValues.image = data.image;
  if (data.addons !== undefined) updateValues.addons = data.addons;
  if (data.variants !== undefined) updateValues.variants = data.variants;
  if (data.isAvailable !== undefined) updateValues.isAvailable = data.isAvailable;
  if (data.isFeatured !== undefined) updateValues.isFeatured = data.isFeatured;

  const [item] = await db.update(menuItemsTable).set(updateValues).where(eq(menuItemsTable.id, id)).returning();
  if (!item) {
    res.status(404).json({ error: "Menu item not found" });
    return;
  }
  res.json(formatItem(item));
});

router.delete("/menu/:id", requireAuth, requireRole("admin", "kitchen", "staff"), async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const [item] = await db.delete(menuItemsTable).where(eq(menuItemsTable.id, id)).returning();
  if (!item) {
    res.status(404).json({ error: "Menu item not found" });
    return;
  }
  res.json({ message: "Menu item deleted" });
});

export default router;
