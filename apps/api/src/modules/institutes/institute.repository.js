import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { institutes } from "../../db/schema/institutes.js";
import { users } from "../../db/schema/users.js";
import { randomBytes } from "crypto";

// Fix #7/#17: use 8 random bytes → 16 hex chars (~18 quintillion combinations)
// Previous: randomBytes(4).slice(0,6) gave only ~16 million combinations.
function generateInviteCode() {
  return randomBytes(8).toString("hex").toUpperCase();
}

export async function createInstituteRecord({ name, domain }) {
  const inviteCode = generateInviteCode();
  const [institute] = await db.insert(institutes).values({ name, domain, inviteCode }).returning();
  return institute;
}

export async function updateUserInstitute(userId, instituteId) {
  const [user] = await db.update(users).set({ instituteId }).where(eq(users.id, userId)).returning();
  return user;
}

/** Create institute and link owner in one transaction (P1-06). */
export async function createInstituteAndLinkUser({ name, domain, userId }) {
  return db.transaction(async (tx) => {
    const inviteCode = generateInviteCode();
    const [institute] = await tx.insert(institutes).values({ name, domain, inviteCode }).returning();
    const [user] = await tx
      .update(users)
      .set({ instituteId: institute.id, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return { institute, user };
  });
}

export async function findInstituteById(instituteId) {
  const [institute] = await db.select().from(institutes).where(eq(institutes.id, instituteId));
  return institute || null;
}

export async function findInstituteByInviteCode(inviteCode) {
  const [institute] = await db.select().from(institutes).where(eq(institutes.inviteCode, inviteCode));
  return institute || null;
}

export async function generateInviteCodeForInstitute(instituteId) {
  const inviteCode = generateInviteCode();
  const [updated] = await db
    .update(institutes)
    .set({ inviteCode, updatedAt: new Date() })
    .where(eq(institutes.id, instituteId))
    .returning();
  return updated;
}

export async function deleteInviteCodeForInstitute(instituteId) {
  const [updated] = await db
    .update(institutes)
    .set({ inviteCode: null, updatedAt: new Date() })
    .where(eq(institutes.id, instituteId))
    .returning();
  return updated;
}

/**
 * Update branding fields for an institute.
 * Only updates fields that are explicitly provided (undefined = untouched).
 */
export async function updateInstituteBranding(instituteId, { logoUrl, brandColor, tagline }) {
  const patch = { updatedAt: new Date() };
  if (logoUrl    !== undefined) patch.logoUrl    = logoUrl;
  if (brandColor !== undefined) patch.brandColor = brandColor;
  if (tagline    !== undefined) patch.tagline    = tagline;

  const [updated] = await db
    .update(institutes)
    .set(patch)
    .where(eq(institutes.id, instituteId))
    .returning();
  return updated || null;
}
