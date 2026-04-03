import { Router, type IRouter, type Request } from "express";
import { db, ordersTable, menuItemsTable, usersTable, rewardTransactionsTable } from "@workspace/db";
import { eq, and, gte, desc, inArray } from "drizzle-orm";
import {
  CreateOrderBody,
  UpdateOrderStatusBody,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";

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

router.get("/orders", requireAuth, async (req, res): Promise<void> => {
  const authReq = req as Request & { user: { userId: string; role: string } };
  const { status, customerId } = req.query as { status?: string; customerId?: string };

  const conditions = [];

  if (authReq.user.role === "customer") {
    conditions.push(eq(ordersTable.customerId, authReq.user.userId));
  } else if (customerId) {
    conditions.push(eq(ordersTable.customerId, customerId));
  }

  if (status) {
    const statuses = status.split(",").map(value => value.trim()).filter(Boolean) as Array<"placed" | "preparing" | "ready" | "picked_up" | "served" | "cancelled">;
    if (statuses.length === 1) {
      conditions.push(eq(ordersTable.status, statuses[0]));
    } else if (statuses.length > 1) {
      conditions.push(inArray(ordersTable.status, statuses));
    }
  }

  const orders = conditions.length > 0
    ? await db.select().from(ordersTable).where(and(...conditions)).orderBy(ordersTable.createdAt)
    : await db.select().from(ordersTable).orderBy(ordersTable.createdAt);

  res.json(orders.map(formatOrder));
});

router.get("/orders/summary", requireAuth, async (_req, res): Promise<void> => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const todayOrders = await db.select().from(ordersTable).where(gte(ordersTable.createdAt, todayStart));

  const totalToday = todayOrders.length;
  const pendingOrders = todayOrders.filter(o => o.status === "placed").length;
  const preparingOrders = todayOrders.filter(o => o.status === "preparing").length;
  const readyOrders = todayOrders.filter(o => o.status === "ready").length;
  const servedToday = todayOrders.filter(o => o.status === "served").length;
  const revenueToday = todayOrders
    .filter(o => o.status !== "cancelled")
    .reduce((sum, o) => sum + parseFloat(o.total as string), 0);

  res.json({ totalToday, pendingOrders, preparingOrders, readyOrders, servedToday, revenueToday });
});

router.post("/orders", requireAuth, async (req, res): Promise<void> => {
  const authReq = req as Request & { user: { userId: string; role: string } };
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { items, tableNumber, paymentMethod, promoCode, specialInstructions, customerName } = parsed.data;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, authReq.user.userId));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  let subtotal = 0;
  const orderItems = [];

  for (const item of items) {
    const [menuItem] = await db.select().from(menuItemsTable).where(eq(menuItemsTable.id, item.menuItemId));
    if (!menuItem) {
      res.status(400).json({ error: `Menu item ${item.menuItemId} not found` });
      return;
    }
    const itemPrice = parseFloat(menuItem.price as string);
    subtotal += itemPrice * item.qty;
    orderItems.push({
      menuItemId: item.menuItemId,
      menuItemName: menuItem.name,
      qty: item.qty,
      price: itemPrice,
      addons: item.addons ?? [],
      notes: item.notes,
    });
  }

  let discount = 0;
  if (promoCode === "STITCH10") discount = subtotal * 0.1;
  if (promoCode === "WELCOME20") discount = subtotal * 0.2;

  const discountedSubtotal = subtotal - discount;
  const tax = discountedSubtotal * 0.05;
  const serviceFee = discountedSubtotal * 0.02;
  const total = discountedSubtotal + tax + serviceFee;

  const [order] = await db.insert(ordersTable).values({
    customerId: authReq.user.userId,
    customerName: customerName ?? user.name,
    items: orderItems as object,
    tableNumber: tableNumber ?? null,
    paymentMethod: paymentMethod as "cash" | "card" | "upi",
    paymentStatus: "pending",
    subtotal: String(subtotal.toFixed(2)),
    tax: String(tax.toFixed(2)),
    serviceFee: String(serviceFee.toFixed(2)),
    total: String(total.toFixed(2)),
    promoCode: promoCode ?? null,
    discount: String(discount.toFixed(2)),
    specialInstructions: specialInstructions ?? null,
  }).returning();

  const pointsEarned = Math.floor(total);
  await db.update(usersTable).set({ rewardPoints: user.rewardPoints + pointsEarned }).where(eq(usersTable.id, user.id));
  await db.insert(rewardTransactionsTable).values({
    userId: user.id,
    type: "earned",
    points: pointsEarned,
    description: `Points earned for order #${order.id.slice(0, 8)}`,
  });

  res.status(201).json(formatOrder(order));
});

router.get("/orders/last", requireAuth, async (req, res): Promise<void> => {
  const authReq = req as Request & { user: { userId: string; role: string } };
  const [order] = await db
    .select()
    .from(ordersTable)
    .where(and(eq(ordersTable.customerId, authReq.user.userId), eq(ordersTable.status, "served")))
    .orderBy(desc(ordersTable.updatedAt), desc(ordersTable.createdAt));

  if (!order) {
    res.status(404).json({ error: "No completed order found" });
    return;
  }

  res.json(formatOrder(order));
});

router.get("/orders/:id", requireAuth, async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  res.json(formatOrder(order));
});

router.patch("/orders/:id/status", requireAuth, async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const authReq = req as Request & { user: { userId: string; role: string } };
  const parsed = UpdateOrderStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  if ((authReq.user.role === "waiter" || authReq.user.role === "customer") && !["picked_up", "served"].includes(parsed.data.status)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const paymentStatus = parsed.data.status === "served" ? "paid" : undefined;
  const [order] = await db.update(ordersTable).set({ status: parsed.data.status, paymentStatus }).where(eq(ordersTable.id, id)).returning();
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  res.json(formatOrder(order));
});

export default router;
