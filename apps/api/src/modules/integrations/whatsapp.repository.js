import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { whatsappConfigs } from "../../db/schema/whatsapp-configs.js";
import { encrypt, decrypt } from "../../lib/encryption.js";

/**
 * Upsert WhatsApp config for an institute.
 * On conflict (same institute_id), updates the credentials.
 */
export async function upsertWhatsappConfig(instituteId, {
  whatsappPhoneId,
  whatsappAccessToken,
  whatsappBusinessId,
  displayPhoneNumber,
}) {
  const encryptedToken = encrypt(whatsappAccessToken);
  const [row] = await db
    .insert(whatsappConfigs)
    .values({
      instituteId,
      whatsappPhoneId,
      whatsappAccessToken: encryptedToken,
      whatsappBusinessId,
      displayPhoneNumber: displayPhoneNumber || null,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: whatsappConfigs.instituteId,
      set: {
        whatsappPhoneId,
        whatsappAccessToken: encryptedToken,
        whatsappBusinessId,
        displayPhoneNumber: displayPhoneNumber || null,
        tokenExpiredAt: null, // Clear any previous expiry on reconnect
        updatedAt: new Date(),
      },
    })
    .returning();
  
  if (row) {
    row.whatsappAccessToken = decrypt(row.whatsappAccessToken);
  }
  return row;
}

/** Find WhatsApp config for an institute. Returns null if not connected. */
export async function findWhatsappConfig(instituteId) {
  const [row] = await db
    .select()
    .from(whatsappConfigs)
    .where(eq(whatsappConfigs.instituteId, instituteId));
    
  if (row) {
    row.whatsappAccessToken = decrypt(row.whatsappAccessToken);
  }
  return row || null;
}

/** Delete WhatsApp config row for an institute (disconnect). */
export async function deleteWhatsappConfig(instituteId) {
  await db
    .delete(whatsappConfigs)
    .where(eq(whatsappConfigs.instituteId, instituteId));
}

/**
 * Mark the WhatsApp token as expired for an institute.
 * Called when Meta returns error code 190 (token revoked/expired).
 * This surfaces a "Reconnect required" state on the settings API.
 */
export async function markWhatsappTokenExpired(instituteId) {
  await db
    .update(whatsappConfigs)
    .set({ tokenExpiredAt: new Date(), updatedAt: new Date() })
    .where(eq(whatsappConfigs.instituteId, instituteId));
}
