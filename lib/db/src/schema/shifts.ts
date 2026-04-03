import { pgTable, text, numeric, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const staffShiftsTable = pgTable("staff_shifts", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  staffId: text("staff_id").notNull().references(() => usersTable.id),
  clockIn: timestamp("clock_in", { withTimezone: true }).notNull().defaultNow(),
  clockOut: timestamp("clock_out", { withTimezone: true }),
  hoursWorked: numeric("hours_worked", { precision: 5, scale: 2 }),
  isActive: boolean("is_active").notNull().default(true),
});

export const insertStaffShiftSchema = createInsertSchema(staffShiftsTable).omit({ id: true });
export type InsertStaffShift = z.infer<typeof insertStaffShiftSchema>;
export type StaffShift = typeof staffShiftsTable.$inferSelect;
