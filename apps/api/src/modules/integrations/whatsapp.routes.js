import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.js";
import { roleGuard } from "../../middleware/role-guard.js";
import { planGuard } from "../../middleware/plan-guard.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { success } from "../../lib/utils.js";
import { ValidationError } from "../../lib/errors.js";
import { whatsappConnectLimiter } from "../../middleware/rate-limiter.js";
import {
  connectWhatsapp,
  getWhatsappSettings,
  disconnectWhatsapp,
} from "./whatsapp.service.js";

export const whatsappRouter = Router();

// ─── All routes require auth + owner role + pro plan ─────────────────────────
whatsappRouter.use(authMiddleware, roleGuard("owner"), planGuard("pro"));

/**
 * POST /api/integrations/whatsapp/connect
 * Body: { code: string, wabaId?: string, phoneNumberId?: string, redirectUri?: string }
 *   — code: temporary OAuth code from Meta Embedded Signup popup
 *   — wabaId / phoneNumberId: optional hints from WA_EMBEDDED_SIGNUP postMessage
 *   — redirectUri: page URL where FB.login was called (must match Meta OAuth dialog)
 *
 * Rate-limited to 5 attempts / 15 min per IP to prevent Meta API quota abuse.
 */
whatsappRouter.post(
  "/connect",
  whatsappConnectLimiter,
  asyncHandler(async (req, res) => {
    const { code, wabaId, phoneNumberId, redirectUri } = req.body;
    if (!code) throw new ValidationError("OAuth code is required.");

    const instituteId = req.user.instituteId;
    if (!instituteId) throw new ValidationError("No institute linked to this account.");

    const signupHints = {};
    if (wabaId) signupHints.wabaId = String(wabaId);
    if (phoneNumberId) signupHints.phoneNumberId = String(phoneNumberId);
    if (redirectUri) signupHints.redirectUri = String(redirectUri);

    const result = await connectWhatsapp(instituteId, code, signupHints);
    return success(res, result, "WhatsApp Business connected successfully.");
  })
);

/**
 * GET /api/integrations/whatsapp/settings
 * Returns connection status and masked phone number.
 */
whatsappRouter.get(
  "/settings",
  asyncHandler(async (req, res) => {
    const instituteId = req.user.instituteId;
    if (!instituteId) return success(res, { connected: false, phoneNumber: null }, "OK");

    const settings = await getWhatsappSettings(instituteId);
    return success(res, settings, "WhatsApp settings retrieved.");
  })
);

/**
 * DELETE /api/integrations/whatsapp/disconnect
 * Removes custom WhatsApp credentials for the institute.
 *
 * Rate-limited to 5 attempts / 15 min per IP.
 */
whatsappRouter.delete(
  "/disconnect",
  whatsappConnectLimiter,
  asyncHandler(async (req, res) => {
    const instituteId = req.user.instituteId;
    if (!instituteId) throw new ValidationError("No institute linked to this account.");

    await disconnectWhatsapp(instituteId);
    return success(res, null, "WhatsApp Business disconnected.");
  })
);
