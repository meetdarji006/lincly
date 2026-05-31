import { eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { teachers } from "../../db/schema/teachers.js";
import { users } from "../../db/schema/users.js";

export async function findUserByEmail(email) {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  return user || null;
}

export async function findUserById(userId) {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  return user || null;
}

export async function createUser(values) {
  const [user] = await db.insert(users).values(values).returning();
  return user;
}

export async function markUserVerified(email) {
  const [user] = await db.update(users).set({ isVerified: true }).where(eq(users.email, email)).returning();
  return user || null;
}

export async function updateUserPassword(email, passwordHash) {
  const [user] = await db
    .update(users)
    .set({
      passwordHash,
      tokenVersion: sql`${users.tokenVersion} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(users.email, email))
    .returning();
  return user || null;
}

export async function findUserTokenVersion(userId) {
  const [row] = await db
    .select({ tokenVersion: users.tokenVersion })
    .from(users)
    .where(eq(users.id, userId));
  return row?.tokenVersion ?? 0;
}

export async function incrementUserTokenVersion(userId) {
  await db
    .update(users)
    .set({
      tokenVersion: sql`${users.tokenVersion} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId));
}

export async function updateUserProfile(userId, { name, passwordHash }) {
  const [user] = await db
    .update(users)
    .set({
      ...(name && { name }),
      ...(passwordHash && { passwordHash }),
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId))
    .returning();
  return user || null;
}

export async function findTeacherIdByUserId(userId) {
  const [teacher] = await db.select({ id: teachers.id }).from(teachers).where(eq(teachers.userId, userId));
  return teacher?.id ?? null;
}
