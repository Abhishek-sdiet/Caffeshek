import { Router, type IRouter, type Request } from "express";
import { db, rewardsTable, rewardTransactionsTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { RedeemRewardBody } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.get("/rewards", async (_req, res): Promise<void> => {
  const rewards = await db.select().from(rewardsTable).where(eq(rewardsTable.isActive, true));
  res.json(rewards.map(r => ({
    id: r.id,
    name: r.name,
    description: r.description,
    pointsRequired: r.pointsRequired,
    type: r.type,
    value: r.value ? parseFloat(r.value as string) : undefined,
    isActive: r.isActive,
  })));
});

router.get("/rewards/my-points", requireAuth, async (req, res): Promise<void> => {
  const authReq = req as Request & { user: { userId: string; role: string } };
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, authReq.user.userId));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const transactions = await db.select().from(rewardTransactionsTable)
    .where(eq(rewardTransactionsTable.userId, authReq.user.userId));

  const totalEarned = transactions.filter(t => t.type === "earned").reduce((sum, t) => sum + t.points, 0);
  const totalRedeemed = transactions.filter(t => t.type === "redeemed").reduce((sum, t) => sum + t.points, 0);

  res.json({
    currentPoints: user.rewardPoints,
    totalEarned,
    totalRedeemed,
    transactions: transactions.map(t => ({
      id: t.id,
      type: t.type,
      points: t.points,
      description: t.description,
      createdAt: t.createdAt,
    })),
  });
});

router.post("/rewards/redeem", requireAuth, async (req, res): Promise<void> => {
  const authReq = req as Request & { user: { userId: string; role: string } };
  const parsed = RedeemRewardBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [reward] = await db.select().from(rewardsTable).where(eq(rewardsTable.id, parsed.data.rewardId));
  if (!reward || !reward.isActive) {
    res.status(404).json({ error: "Reward not found" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, authReq.user.userId));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  if (user.rewardPoints < reward.pointsRequired) {
    res.status(400).json({ error: "Insufficient reward points" });
    return;
  }

  await db.update(usersTable).set({ rewardPoints: user.rewardPoints - reward.pointsRequired }).where(eq(usersTable.id, user.id));
  await db.insert(rewardTransactionsTable).values({
    userId: user.id,
    type: "redeemed",
    points: reward.pointsRequired,
    description: `Redeemed: ${reward.name}`,
  });

  res.json({ message: `Successfully redeemed: ${reward.name}` });
});

export default router;
