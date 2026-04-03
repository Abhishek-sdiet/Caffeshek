import { Router, type IRouter } from "express";
import { db, seatsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateSeatBody, UpdateSeatBody } from "@workspace/api-zod";
import { requireAuth, requireRole } from "../lib/auth";

const router: IRouter = Router();

function formatSeat(seat: typeof seatsTable.$inferSelect) {
  return {
    id: seat.id,
    seatNumber: seat.seatNumber,
    status: seat.status,
    capacity: seat.capacity,
    assignedStaff: seat.assignedStaff,
    zone: seat.zone,
  };
}

router.get("/seats", async (_req, res): Promise<void> => {
  const seats = await db.select().from(seatsTable);
  res.json(seats.map(formatSeat));
});

router.get("/seats/availability", async (_req, res): Promise<void> => {
  const seats = await db.select().from(seatsTable);
  res.json({
    total: seats.length,
    available: seats.filter(s => s.status === "available").length,
    occupied: seats.filter(s => s.status === "occupied").length,
    reserved: seats.filter(s => s.status === "reserved").length,
  });
});

router.post("/seats", requireAuth, requireRole("admin", "kitchen", "staff"), async (req, res): Promise<void> => {
  const parsed = CreateSeatBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [seat] = await db.insert(seatsTable).values({
    seatNumber: parsed.data.seatNumber,
    capacity: parsed.data.capacity,
    zone: parsed.data.zone ?? null,
  }).returning();
  res.status(201).json(formatSeat(seat));
});

router.patch("/seats/:id", requireAuth, requireRole("admin", "kitchen", "staff"), async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = UpdateSeatBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;
  const updateValues: Record<string, unknown> = {};
  if (data.status !== undefined) updateValues.status = data.status;
  if (data.assignedStaff !== undefined) updateValues.assignedStaff = data.assignedStaff;
  if (data.capacity !== undefined) updateValues.capacity = data.capacity;
  if (data.zone !== undefined) updateValues.zone = data.zone;

  const [seat] = await db.update(seatsTable).set(updateValues).where(eq(seatsTable.id, id)).returning();
  if (!seat) {
    res.status(404).json({ error: "Seat not found" });
    return;
  }
  res.json(formatSeat(seat));
});

router.patch("/tables/:id/status", requireAuth, requireRole("admin", "waiter"), async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = UpdateSeatBody.safeParse(req.body);
  if (!parsed.success || parsed.data.status === undefined) {
    res.status(400).json({ error: "Table status is required" });
    return;
  }

  const [seat] = await db.update(seatsTable).set({ status: parsed.data.status }).where(eq(seatsTable.id, id)).returning();
  if (!seat) {
    res.status(404).json({ error: "Seat not found" });
    return;
  }

  res.json(formatSeat(seat));
});

router.delete("/seats/:id", requireAuth, requireRole("admin"), async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const [seat] = await db.delete(seatsTable).where(eq(seatsTable.id, id)).returning();
  if (!seat) {
    res.status(404).json({ error: "Seat not found" });
    return;
  }
  res.json({ message: "Seat deleted" });
});

export default router;
