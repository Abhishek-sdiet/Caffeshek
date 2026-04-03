import { Router, type IRouter } from "express";
import { db, ordersTable } from "@workspace/db";
import { and, desc, eq } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";

const router: IRouter = Router();

function formatOrder(order: typeof ordersTable.$inferSelect) {
  return {
    id: order.id,
    customerId: order.customerId,
    customerName: order.customerName,
    items: (order.items as object[]) ?? [],
    status: order.status,
    tableNumber: order.tableNumber,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    subtotal: parseFloat(order.subtotal as string),
    tax: parseFloat(order.tax as string),
    serviceFee: parseFloat(order.serviceFee as string),
    total: parseFloat(order.total as string),
    promoCode: order.promoCode,
    discount: order.discount ? parseFloat(order.discount as string) : 0,
    specialInstructions: order.specialInstructions,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

router.get("/waiter/orders/pending", requireAuth, requireRole("waiter", "admin"), async (_req, res): Promise<void> => {
  const orders = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.status, "ready"))
    .orderBy(desc(ordersTable.updatedAt), desc(ordersTable.createdAt));

  res.json(orders.map(formatOrder));
});

router.patch("/waiter/orders/:id/received", requireAuth, requireRole("waiter", "admin"), async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const [order] = await db
    .update(ordersTable)
    .set({ status: "picked_up" })
    .where(and(eq(ordersTable.id, id), eq(ordersTable.status, "ready")))
    .returning();

  if (!order) {
    res.status(404).json({ error: "Ready order not found" });
    return;
  }

  res.json(formatOrder(order));
});

router.patch("/waiter/orders/:id/served", requireAuth, requireRole("waiter", "admin"), async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const [order] = await db
    .update(ordersTable)
    .set({ status: "served", paymentStatus: "paid" })
    .where(and(eq(ordersTable.id, id), eq(ordersTable.status, "picked_up")))
    .returning();

  if (!order) {
    res.status(404).json({ error: "Picked up order not found" });
    return;
  }

  res.json(formatOrder(order));
});

export default router;
