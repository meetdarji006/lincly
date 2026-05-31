import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { institutes } from "../../db/schema/institutes.js";
import { users } from "../../db/schema/users.js";

export async function createInstituteRecord({ name, domain }) {
  const [institute] = await db.insert(institutes).values({ name, domain }).returning();
  return institute;
}

export async function updateUserInstitute(userId, instituteId) {
  const [user] = await db.update(users).set({ instituteId }).where(eq(users.id, userId)).returning();
  return user;
}

/** Create institute and link owner in one transaction (P1-06). */
export async function createInstituteAndLinkUser({ name, domain, userId }) {
  return db.transaction(async (tx) => {
    const [institute] = await tx.insert(institutes).values({ name, domain }).returning();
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
