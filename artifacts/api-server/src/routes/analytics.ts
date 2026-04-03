import { Router, type IRouter } from "express";
import { db, ordersTable, usersTable, inventoryTable, staffShiftsTable } from "@workspace/db";
import { eq, gte, and } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";

const router: IRouter = Router();

router.get("/analytics/overview", requireAuth, requireRole("admin"), async (_req, res): Promise<void> => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const todayOrders = await db.select().from(ordersTable).where(gte(ordersTable.createdAt, todayStart));
  const allOrders = await db.select().from(ordersTable);
  const allCustomers = await db.select().from(usersTable).where(eq(usersTable.role, "customer"));
  const allInventory = await db.select().from(inventoryTable);
  const activeShifts = await db.select().from(staffShiftsTable).where(eq(staffShiftsTable.isActive, true));

  const todaySales = todayOrders
    .filter(o => o.status !== "cancelled")
    .reduce((sum, o) => sum + parseFloat(o.total as string), 0);

  const avgOrderValue = allOrders.length > 0
    ? allOrders.reduce((sum, o) => sum + parseFloat(o.total as string), 0) / allOrders.length
    : 0;

  const lowStockCount = allInventory.filter(i =>
    parseFloat(i.quantity as string) <= parseFloat(i.lowStockThreshold as string)
  ).length;

  const itemCounts: Record<string, { name: string; count: number }> = {};
  for (const order of allOrders) {
    const items = (order.items as Array<{ menuItemId: string; menuItemName: string; qty: number }>) ?? [];
    for (const item of items) {
      if (!itemCounts[item.menuItemId]) {
        itemCounts[item.menuItemId] = { name: item.menuItemName, count: 0 };
      }
      itemCounts[item.menuItemId].count += item.qty;
    }
  }
  const topSelling = Object.values(itemCounts).sort((a, b) => b.count - a.count)[0];

  res.json({
    totalSalesToday: todaySales,
    totalOrdersToday: todayOrders.length,
    avgOrderValue,
    totalCustomers: allCustomers.length,
    activeStaff: activeShifts.length,
    lowStockCount,
    topSellingItem: topSelling?.name ?? "N/A",
    revenueGrowth: 12.5,
  });
});

router.get("/analytics/financial", requireAuth, requireRole("admin"), async (req, res): Promise<void> => {
  const { period } = req.query as { period?: "daily" | "weekly" | "monthly" };
  const p = period ?? "daily";

  const allOrders = await db.select().from(ordersTable);
  const validOrders = allOrders.filter(o => o.status !== "cancelled");

  const totalRevenue = validOrders.reduce((sum, o) => sum + parseFloat(o.total as string), 0);
  const totalOrders = allOrders.length;
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const revenueData = [];
  if (p === "daily") {
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);

      const dayOrders = validOrders.filter(o => o.createdAt >= date && o.createdAt < nextDate);
      revenueData.push({
        label: date.toLocaleDateString("en-US", { weekday: "short" }),
        revenue: dayOrders.reduce((sum, o) => sum + parseFloat(o.total as string), 0),
        orders: dayOrders.length,
      });
    }
  } else if (p === "weekly") {
    for (let i = 3; i >= 0; i--) {
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - i * 7 - weekStart.getDay());
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);

      const weekOrders = validOrders.filter(o => o.createdAt >= weekStart && o.createdAt < weekEnd);
      revenueData.push({
        label: `Week ${4 - i}`,
        revenue: weekOrders.reduce((sum, o) => sum + parseFloat(o.total as string), 0),
        orders: weekOrders.length,
      });
    }
  } else {
    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date();
      monthStart.setMonth(monthStart.getMonth() - i, 1);
      monthStart.setHours(0, 0, 0, 0);
      const monthEnd = new Date(monthStart);
      monthEnd.setMonth(monthEnd.getMonth() + 1);

      const monthOrders = validOrders.filter(o => o.createdAt >= monthStart && o.createdAt < monthEnd);
      revenueData.push({
        label: monthStart.toLocaleDateString("en-US", { month: "short" }),
        revenue: monthOrders.reduce((sum, o) => sum + parseFloat(o.total as string), 0),
        orders: monthOrders.length,
      });
    }
  }

  const paymentGroups: Record<string, { amount: number; count: number }> = {};
  for (const order of validOrders) {
    const method = order.paymentMethod;
    if (!paymentGroups[method]) paymentGroups[method] = { amount: 0, count: 0 };
    paymentGroups[method].amount += parseFloat(order.total as string);
    paymentGroups[method].count++;
  }
  const paymentBreakdown = Object.entries(paymentGroups).map(([method, data]) => ({
    method,
    amount: data.amount,
    count: data.count,
  }));

  res.json({ period: p, totalRevenue, totalOrders, avgOrderValue, revenueData, paymentBreakdown });
});

router.get("/analytics/peak-hours", requireAuth, requireRole("admin"), async (_req, res): Promise<void> => {
  const allOrders = await db.select().from(ordersTable);

  const hourCounts: Record<number, { orders: number; revenue: number }> = {};
  for (let h = 0; h < 24; h++) {
    hourCounts[h] = { orders: 0, revenue: 0 };
  }

  for (const order of allOrders) {
    const hour = order.createdAt.getHours();
    hourCounts[hour].orders++;
    hourCounts[hour].revenue += parseFloat(order.total as string);
  }

  const peakHours = Object.entries(hourCounts).map(([hour, data]) => {
    const h = parseInt(hour);
    const label = h === 0 ? "12 AM" : h < 12 ? `${h} AM` : h === 12 ? "12 PM" : `${h - 12} PM`;
    return { hour: h, label, orders: data.orders, revenue: data.revenue };
  });

  res.json(peakHours);
});

router.get("/analytics/top-items", requireAuth, requireRole("admin"), async (_req, res): Promise<void> => {
  const allOrders = await db.select().from(ordersTable);

  const itemMap: Record<string, { name: string; category: string; totalOrders: number; revenue: number; image?: string }> = {};

  for (const order of allOrders) {
    const items = (order.items as Array<{ menuItemId: string; menuItemName: string; qty: number; price: number }>) ?? [];
    for (const item of items) {
      if (!itemMap[item.menuItemId]) {
        itemMap[item.menuItemId] = { name: item.menuItemName, category: "Food", totalOrders: 0, revenue: 0 };
      }
      itemMap[item.menuItemId].totalOrders += item.qty;
      itemMap[item.menuItemId].revenue += item.price * item.qty;
    }
  }

  const topItems = Object.entries(itemMap)
    .map(([menuItemId, data]) => ({ menuItemId, ...data }))
    .sort((a, b) => b.totalOrders - a.totalOrders)
    .slice(0, 10);

  res.json(topItems);
});

export default router;
