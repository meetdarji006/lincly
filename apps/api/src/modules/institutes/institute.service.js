import { signAccessToken, signRefreshToken } from "../../lib/jwt.js";
import { storeRefreshToken } from "../../lib/refresh-token.js";
import { invalidateMeCache } from "../auth/auth.service.js";
import { updateUserProfile } from "../auth/auth.repository.js";
import { hashPassword } from "../../lib/password.js";
import {
  createInstituteAndLinkUser,
  findInstituteById,
  updateInstituteBranding,
} from "./institute.repository.js";
import { withoutPasswordHash } from "./institute.serializer.js";
import { imagekit } from "../../config/imagekit.js";
import { logger } from "../../middleware/logger.js";
import { ValidationError } from "../../lib/errors.js";

export async function createInstitute({ user, payload }) {
  if (payload.ownerName || payload.ownerPassword) {
    const patch = {};
    if (payload.ownerName) patch.name = payload.ownerName;
    if (payload.ownerPassword) {
      patch.passwordHash = await hashPassword(payload.ownerPassword);
    }
    await updateUserProfile(user.id, patch);
  }

  const { institute, user: updatedUser } = await createInstituteAndLinkUser({
    name: payload.name,
    domain: payload.domain,
    userId: user.id,
  });
  invalidateMeCache(user.id);
  const tokenPayload = {
    id: updatedUser.id,
    email: updatedUser.email,
    role: updatedUser.role,
    instituteId: updatedUser.instituteId,
  };

  const refreshToken = signRefreshToken(tokenPayload);
  // HIGH-06 FIX: persist the refresh token so /auth/refresh works after onboarding.
  // Without this, the token was issued but never stored → user silently logged out in 15 min.
  await storeRefreshToken(updatedUser.id, refreshToken);

  return {
    institute,
    user:         withoutPasswordHash(updatedUser),
    accessToken:  signAccessToken(tokenPayload),
    refreshToken,
  };
}

export async function getMyInstitute({ user }) {
  if (!user.instituteId) return { institute: null };
  return { institute: await findInstituteById(user.instituteId) };
}

/**
 * Update institute branding: logo upload + color + tagline.
 * @param {object} options
 * @param {object}   options.user     — authenticated req.user
 * @param {object}   [options.file]   — multer file buffer (optional — logo)
 * @param {object}   options.payload  — { brandColor?, tagline? }
 */
export async function updateBranding({ user, file, payload }) {
  const { instituteId } = user;
  if (!instituteId) throw new ValidationError("No institute linked to this account.");

  let logoUrl;

  // Upload logo to ImageKit if a file was provided
  if (file) {
    try {
      const cleanName = file.originalname
        ? file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")
        : `logo_${Date.now()}`;

      const uploaded = await imagekit.upload({
        file:              file.buffer,
        fileName:          cleanName,
        folder:            `/lincly/institutes/${instituteId}/logo`,
        useUniqueFileName: true,
      });
      logoUrl = uploaded.url;
    } catch (err) {
      logger.error({ err, instituteId }, "[Branding] Logo upload to ImageKit failed");
      throw new ValidationError("Logo upload failed. Please try again.");
    }
  }

  const updated = await updateInstituteBranding(instituteId, {
    ...(logoUrl           !== undefined && { logoUrl }),
    ...(payload.brandColor !== undefined && { brandColor: payload.brandColor }),
    ...(payload.tagline    !== undefined && { tagline:    payload.tagline }),
  });

  return { institute: updated };
}

