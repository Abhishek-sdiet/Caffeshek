import { pgTable, text, integer, numeric, boolean, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const rewardTypeEnum = pgEnum("reward_type", ["discount", "freeItem", "special"]);
export const rewardTransactionTypeEnum = pgEnum("reward_transaction_type", ["earned", "redeemed"]);

export const rewardsTable = pgTable("rewards", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  description: text("description"),
  pointsRequired: integer("points_required").notNull(),
  type: rewardTypeEnum("type").notNull(),
  value: numeric("value", { precision: 10, scale: 2 }),
  isActive: boolean("is_active").notNull().default(true),
});

export const rewardTransactionsTable = pgTable("reward_transactions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => usersTable.id),
  type: rewardTransactionTypeEnum("type").notNull(),
  points: integer("points").notNull(),
  description: text("description").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertRewardSchema = createInsertSchema(rewardsTable).omit({ id: true });
export type InsertReward = z.infer<typeof insertRewardSchema>;
export type Reward = typeof rewardsTable.$inferSelect;

export const insertRewardTransactionSchema = createInsertSchema(rewardTransactionsTable).omit({ id: true, createdAt: true });
export type InsertRewardTransaction = z.infer<typeof insertRewardTransactionSchema>;
export type RewardTransaction = typeof rewardTransactionsTable.$inferSelect;
