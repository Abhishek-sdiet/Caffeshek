import { pgTable, text, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const seatStatusEnum = pgEnum("seat_status", ["available", "occupied", "reserved"]);

export const seatsTable = pgTable("seats", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  seatNumber: text("seat_number").notNull().unique(),
  status: seatStatusEnum("status").notNull().default("available"),
  capacity: integer("capacity").notNull().default(2),
  assignedStaff: text("assigned_staff"),
  zone: text("zone"),
});

export const insertSeatSchema = createInsertSchema(seatsTable).omit({ id: true });
export type InsertSeat = z.infer<typeof insertSeatSchema>;
export type Seat = typeof seatsTable.$inferSelect;
