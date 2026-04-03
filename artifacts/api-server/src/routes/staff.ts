import { Router, type IRouter, type Request } from "express";
import { db, staffShiftsTable, usersTable } from "@workspace/db";
import { eq, and, isNull } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";

const router: IRouter = Router();

function formatShift(shift: typeof staffShiftsTable.$inferSelect, staffName: string, staffRole: string) {
  return {
    id: shift.id,
    staffId: shift.staffId,
    staffName,
    staffRole,
    clockIn: shift.clockIn,
    clockOut: shift.clockOut ?? undefined,
    hoursWorked: shift.hoursWorked ? parseFloat(shift.hoursWorked as string) : undefined,
    isActive: shift.isActive,
  };
}

router.get("/staff", requireAuth, requireRole("admin"), async (_req, res): Promise<void> => {
  const staff = await db.select().from(usersTable).where(eq(usersTable.role, "kitchen"));
  res.json(staff.map(u => ({
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    rewardPoints: u.rewardPoints,
    profileImage: u.profileImage,
    joinedAt: u.joinedAt,
  })));
});

router.get("/staff/shifts", requireAuth, async (req, res): Promise<void> => {
  const authReq = req as Request & { user: { userId: string; role: string } };
  const { staffId } = req.query as { staffId?: string; date?: string };

  const targetStaffId = authReq.user.role === "kitchen" || authReq.user.role === "staff" ? authReq.user.userId : (staffId ?? undefined);

  const shifts = targetStaffId
    ? await db.select().from(staffShiftsTable).where(eq(staffShiftsTable.staffId, targetStaffId))
    : await db.select().from(staffShiftsTable);

  const result = [];
  for (const shift of shifts) {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, shift.staffId));
    result.push(formatShift(shift, user?.name ?? "Unknown", user?.role ?? "staff"));
  }
  res.json(result);
});

router.get("/staff/shifts/active", requireAuth, async (_req, res): Promise<void> => {
  const shifts = await db.select().from(staffShiftsTable).where(eq(staffShiftsTable.isActive, true));
  const result = [];
  for (const shift of shifts) {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, shift.staffId));
    result.push(formatShift(shift, user?.name ?? "Unknown", user?.role ?? "staff"));
  }
  res.json(result);
});

router.post("/staff/clockin", requireAuth, requireRole("kitchen", "staff", "admin"), async (req, res): Promise<void> => {
  const authReq = req as Request & { user: { userId: string; role: string } };

  const [activeShift] = await db.select().from(staffShiftsTable).where(
    and(eq(staffShiftsTable.staffId, authReq.user.userId), eq(staffShiftsTable.isActive, true))
  );

  if (activeShift) {
    res.status(400).json({ error: "Already clocked in" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, authReq.user.userId));
  const [shift] = await db.insert(staffShiftsTable).values({
    staffId: authReq.user.userId,
    isActive: true,
  }).returning();

  res.status(201).json(formatShift(shift, user?.name ?? "Unknown", user?.role ?? "staff"));
});

router.post("/staff/clockout", requireAuth, requireRole("kitchen", "staff", "admin"), async (req, res): Promise<void> => {
  const authReq = req as Request & { user: { userId: string; role: string } };

  const [activeShift] = await db.select().from(staffShiftsTable).where(
    and(eq(staffShiftsTable.staffId, authReq.user.userId), eq(staffShiftsTable.isActive, true))
  );

  if (!activeShift) {
    res.status(400).json({ error: "Not clocked in" });
    return;
  }

  const clockOut = new Date();
  const hoursWorked = (clockOut.getTime() - activeShift.clockIn.getTime()) / (1000 * 60 * 60);

  const [shift] = await db.update(staffShiftsTable).set({
    clockOut,
    hoursWorked: String(hoursWorked.toFixed(2)),
    isActive: false,
  }).where(eq(staffShiftsTable.id, activeShift.id)).returning();

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, authReq.user.userId));
  res.json(formatShift(shift, user?.name ?? "Unknown", user?.role ?? "staff"));
});

export default router;
