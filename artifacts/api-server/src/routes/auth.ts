import { Router, type IRouter, type Request } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { SignupBody, LoginBody } from "@workspace/api-zod";
import { generateToken, requireAuth } from "../lib/auth";

const router: IRouter = Router();

function parseProfileUpdate(body: unknown) {
  if (!body || typeof body !== "object") {
    return { success: false as const, error: "Invalid request body" };
  }

  const data = body as Record<string, unknown>;
  const parsed: {
    name?: string;
    email?: string;
    phone?: string;
    profileImage?: string;
  } = {};

  if (data.name !== undefined) {
    if (typeof data.name !== "string" || data.name.trim().length === 0) {
      return { success: false as const, error: "Name must be a non-empty string" };
    }
    parsed.name = data.name.trim();
  }

  if (data.email !== undefined) {
    if (typeof data.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      return { success: false as const, error: "Email must be valid" };
    }
    parsed.email = data.email.trim();
  }

  if (data.phone !== undefined) {
    if (typeof data.phone !== "string" || !/^\d{10}$/.test(data.phone)) {
      return { success: false as const, error: "Phone number must be exactly 10 digits" };
    }
    parsed.phone = data.phone;
  }

  if (data.profileImage !== undefined) {
    if (typeof data.profileImage !== "string") {
      return { success: false as const, error: "Profile image must be a string" };
    }
    parsed.profileImage = data.profileImage;
  }

  return { success: true as const, data: parsed };
}

router.post("/auth/signup", async (req, res): Promise<void> => {
  const parsed = SignupBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { name, email, phone, password } = parsed.data;

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (existing) {
    res.status(409).json({ error: "Email already in use" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const [user] = await db.insert(usersTable).values({
    name,
    email,
    phone: phone ?? null,
    passwordHash,
    role: "customer",
  }).returning();

  const token = generateToken({ userId: user.id, role: user.role });
  res.status(201).json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      rewardPoints: user.rewardPoints,
      profileImage: user.profileImage,
      joinedAt: user.joinedAt,
    },
  });
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { email, password } = parsed.data;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (!user) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const token = generateToken({ userId: user.id, role: user.role });
  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      rewardPoints: user.rewardPoints,
      profileImage: user.profileImage,
      joinedAt: user.joinedAt,
    },
  });
});

router.post("/auth/logout", (_req, res): void => {
  res.json({ message: "Logged out successfully", clearCart: true });
});

router.get("/auth/me", requireAuth, async (req, res): Promise<void> => {
  const user = (req as Request & { user: { userId: string; role: string } }).user;
  const [dbUser] = await db.select().from(usersTable).where(eq(usersTable.id, user.userId));
  if (!dbUser) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json({
    id: dbUser.id,
    name: dbUser.name,
    email: dbUser.email,
    phone: dbUser.phone,
    role: dbUser.role,
    rewardPoints: dbUser.rewardPoints,
    profileImage: dbUser.profileImage,
    joinedAt: dbUser.joinedAt,
  });
});

router.patch("/auth/me", requireAuth, async (req, res): Promise<void> => {
  const user = (req as Request & { user: { userId: string; role: string } }).user;
  const parsed = parseProfileUpdate(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  if (parsed.data.email) {
    const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, parsed.data.email));
    if (existing && existing.id !== user.userId) {
      res.status(409).json({ error: "Email already in use" });
      return;
    }
  }

  const [updatedUser] = await db.update(usersTable).set({
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone,
    profileImage: parsed.data.profileImage,
  }).where(eq(usersTable.id, user.userId)).returning();

  if (!updatedUser) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json({
    id: updatedUser.id,
    name: updatedUser.name,
    email: updatedUser.email,
    phone: updatedUser.phone,
    role: updatedUser.role,
    rewardPoints: updatedUser.rewardPoints,
    profileImage: updatedUser.profileImage,
    joinedAt: updatedUser.joinedAt,
  });
});

export default router;
