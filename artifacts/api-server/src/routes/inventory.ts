import { Router, type IRouter } from "express";
import { db, inventoryTable } from "@workspace/db";
import { eq, lte, sql } from "drizzle-orm";
import { CreateInventoryItemBody, UpdateInventoryItemBody } from "@workspace/api-zod";
import { requireAuth, requireRole } from "../lib/auth";

const router: IRouter = Router();

function formatItem(item: typeof inventoryTable.$inferSelect) {
  const quantity = parseFloat(item.quantity as string);
  const threshold = parseFloat(item.lowStockThreshold as string);
  return {
    id: item.id,
    ingredientName: item.ingredientName,
    quantity,
    unit: item.unit,
    lowStockThreshold: threshold,
    isLowStock: quantity <= threshold,
    updatedAt: item.updatedAt,
  };
}

router.get("/inventory", requireAuth, requireRole("admin", "staff"), async (_req, res): Promise<void> => {
  const items = await db.select().from(inventoryTable);
  res.json(items.map(formatItem));
});

router.get("/inventory/low-stock", requireAuth, requireRole("admin", "staff"), async (_req, res): Promise<void> => {
  const items = await db.select().from(inventoryTable);
  const lowStock = items.filter(i => parseFloat(i.quantity as string) <= parseFloat(i.lowStockThreshold as string));
  res.json(lowStock.map(formatItem));
});

router.post("/inventory", requireAuth, requireRole("admin"), async (req, res): Promise<void> => {
  const parsed = CreateInventoryItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.insert(inventoryTable).values({
    ingredientName: parsed.data.ingredientName,
    quantity: String(parsed.data.quantity),
    unit: parsed.data.unit,
    lowStockThreshold: String(parsed.data.lowStockThreshold),
  }).returning();
  res.status(201).json(formatItem(item));
});

router.patch("/inventory/:id", requireAuth, requireRole("admin"), async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = UpdateInventoryItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;
  const updateValues: Record<string, unknown> = {};
  if (data.ingredientName !== undefined) updateValues.ingredientName = data.ingredientName;
  if (data.quantity !== undefined) updateValues.quantity = String(data.quantity);
  if (data.unit !== undefined) updateValues.unit = data.unit;
  if (data.lowStockThreshold !== undefined) updateValues.lowStockThreshold = String(data.lowStockThreshold);

  const [item] = await db.update(inventoryTable).set(updateValues).where(eq(inventoryTable.id, id)).returning();
  if (!item) {
    res.status(404).json({ error: "Inventory item not found" });
    return;
  }
  res.json(formatItem(item));
});

router.delete("/inventory/:id", requireAuth, requireRole("admin"), async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const [item] = await db.delete(inventoryTable).where(eq(inventoryTable.id, id)).returning();
  if (!item) {
    res.status(404).json({ error: "Inventory item not found" });
    return;
  }
  res.json({ message: "Inventory item deleted" });
});

export default router;
