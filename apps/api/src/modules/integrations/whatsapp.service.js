import { env } from "../../config/env.js";
import { logger } from "../../middleware/logger.js";
import { ValidationError, InternalServerError } from "../../lib/errors.js";
import {
  upsertWhatsappConfig,
  findWhatsappConfig,
  deleteWhatsappConfig,
} from "./whatsapp.repository.js";

const META_GRAPH_BASE = "https://graph.facebook.com/v25.0";
const META_FETCH_TIMEOUT_MS = 10_000;
const WABA_SCOPES = new Set([
  "whatsapp_business_management",
  "whatsapp_business_messaging",
]);

/**
 * Exchange the temporary OAuth code from Meta Embedded Signup
 * for a long-lived access token, then resolve the WABA and Phone Number ID.
 *
 * Flow:
 *  1. Exchange code → short-lived user token
 *  1.5 Exchange short-lived → long-lived token (60 days)
 *  2. Resolve WABA ID (Embedded Signup hints → shared_waba_id → granular_scopes → /me/businesses)
 *  3. Resolve Phone Number ID (+ display number)
 *  4. Upsert all into whatsapp_configs
 *
 * @param {string} instituteId
 * @param {string} code — OAuth code from FB.login
 * @param {{ wabaId?: string, phoneNumberId?: string, redirectUri?: string }} [signupHints]
 */
export async function connectWhatsapp(instituteId, code, signupHints = {}) {
  if (!code || typeof code !== "string") {
    throw new ValidationError("A valid OAuth code is required.");
  }

  if (!env.META_APP_ID || !env.META_APP_SECRET) {
    throw new InternalServerError(
      "WhatsApp integration is not configured on the server. Contact support."
    );
  }

  const hintWabaId = signupHints.wabaId ? String(signupHints.wabaId) : null;
  const hintPhoneId = signupHints.phoneNumberId ? String(signupHints.phoneNumberId) : null;
  const redirectUri =
    signupHints.redirectUri ||
    env.WHATSAPP_REDIRECT_URI ||
    null;

  // ── Step 1: Exchange code for access token ──────────────────────────────
  let userAccessToken;
  try {
    const tokenData = await exchangeOAuthCode(code, redirectUri);

    if (tokenData.error) {
      const msg = tokenData.error?.message || "Meta token exchange failed";
      logger.warn(
        { code: tokenData.error?.code, subcode: tokenData.error?.error_subcode, msg, redirectUri },
        "[WhatsApp] Token exchange error"
      );

      // if (msg.includes("redirect_uri") || tokenData.error?.error_subcode === 36008) {
      //   const pageUri =
      //     redirectUri ||
      //     env.WHATSAPP_REDIRECT_URI ||
      //     "https://localhost:5173/dashboard/integrations";
      //   throw new ValidationError(
      //     `Meta authorization failed: redirect URI mismatch. \n\n[DEBUG] Backend received redirectUri: "${redirectUri}". \n[DEBUG] Meta's raw error: "${msg}".\n\n` +
      //     "In Meta App → Facebook Login for Business → Settings: " +
      //     "(1) Allowed Domains for JavaScript SDK must be localhost (no https://, no trailing slash), " +
      //     "(2) turn ON \"Embedded Browser OAuth Login\" and \"Login with the JavaScript SDK\", " +
      //     `(3) Valid OAuth Redirect URIs must include: ${pageUri}, ` +
      //     "(4) save, wait 2 minutes, reconnect immediately after the popup closes (code expires in 30s)."
      //   );
      // }

      if (msg.includes("code") && (msg.includes("expired") || msg.includes("invalid"))) {
        throw new ValidationError(
          "Meta authorization failed: the login code expired or was already used. " +
          "Click Connect again and complete the popup quickly — the code is only valid for 30 seconds."
        );
      }

      throw new ValidationError(`Meta authorization failed: ${msg}`);
    }

    userAccessToken = tokenData.access_token;
    if (!userAccessToken) {
      throw new ValidationError("Meta did not return an access token. Please try reconnecting.");
    }
  } catch (err) {
    if (err instanceof ValidationError) throw err;
    if (err.name === "AbortError") {
      throw new InternalServerError("Meta API timed out. Please try again later.");
    }
    throw new InternalServerError(`Token exchange failed: ${err.message}`);
  }

  // ── Step 1.5: Exchange short-lived token for a long-lived token (60 days) ──
  try {
    const ltUrl = new URL(`${META_GRAPH_BASE}/oauth/access_token`);
    ltUrl.searchParams.set("grant_type", "fb_exchange_token");
    ltUrl.searchParams.set("client_id", env.META_APP_ID);
    ltUrl.searchParams.set("client_secret", env.META_APP_SECRET);
    ltUrl.searchParams.set("fb_exchange_token", userAccessToken);

    const ltData = await metaGraphGet(ltUrl.toString());

    if (ltData.access_token) {
      userAccessToken = ltData.access_token;
      logger.info({ instituteId }, "[WhatsApp] Exchanged for long-lived token (60-day)");
    } else {
      logger.warn(
        { err: ltData.error, instituteId },
        "[WhatsApp] Long-lived token exchange failed; using short-lived token (will expire in ~1h)"
      );
    }
  } catch (err) {
    logger.warn(
      { err: err.message, instituteId },
      "[WhatsApp] Long-lived token exchange error — using short-lived fallback"
    );
  }

  // ── Step 2: Resolve WABA ID ─────────────────────────────────────────────
  let wabaId = hintWabaId;

  if (!wabaId) {
    try {
      const wabaUrl = new URL(`${META_GRAPH_BASE}/me`);
      wabaUrl.searchParams.set("fields", "granular_scopes,shared_waba_id");
      wabaUrl.searchParams.set("access_token", userAccessToken);

      const wabaData = await metaGraphGet(wabaUrl.toString());

      if (wabaData.error) {
        const msg = wabaData.error?.message || "Failed to fetch WABA info";
        throw new ValidationError(`Meta WABA fetch failed: ${msg}`);
      }

      wabaId =
        wabaData.shared_waba_id ||
        extractWabaFromGranularScopes(wabaData.granular_scopes);

      if (!wabaId) {
        const bizUrl = new URL(`${META_GRAPH_BASE}/me/businesses`);
        bizUrl.searchParams.set("fields", "whatsapp_business_accounts{id}");
        bizUrl.searchParams.set("access_token", userAccessToken);

        const bizData = await metaGraphGet(bizUrl.toString());
        wabaId = bizData?.data?.[0]?.whatsapp_business_accounts?.data?.[0]?.id;
      }

      if (!wabaId) {
        throw new ValidationError(
          "Could not find a WhatsApp Business Account associated with this Facebook login. " +
          "Please ensure you completed the Embedded Signup flow and selected a WABA."
        );
      }
    } catch (err) {
      if (err instanceof ValidationError) throw err;
      if (err.name === "AbortError") throw new InternalServerError("Meta API timed out.");
      throw new InternalServerError(`WABA fetch failed: ${err.message}`);
    }
  }

  // ── Step 3: Resolve Phone Number ID + display number ────────────────────
  let phoneId = hintPhoneId;
  let displayPhoneNumber = null;

  try {
    if (phoneId) {
      const phoneUrl = new URL(`${META_GRAPH_BASE}/${phoneId}`);
      phoneUrl.searchParams.set("fields", "id,display_phone_number,verified_name");
      phoneUrl.searchParams.set("access_token", userAccessToken);

      const phoneData = await metaGraphGet(phoneUrl.toString());

      if (phoneData.error || !phoneData.id) {
        logger.warn(
          { phoneId, err: phoneData.error, instituteId },
          "[WhatsApp] Embedded Signup phone ID lookup failed; falling back to WABA phone list"
        );
        phoneId = null;
      } else {
        displayPhoneNumber = phoneData.display_phone_number || null;
      }
    }

    if (!phoneId) {
      const phoneUrl = new URL(`${META_GRAPH_BASE}/${wabaId}/phone_numbers`);
      phoneUrl.searchParams.set("fields", "id,display_phone_number,verified_name");
      phoneUrl.searchParams.set("access_token", userAccessToken);

      const phoneData = await metaGraphGet(phoneUrl.toString());

      if (phoneData.error) {
        const msg = phoneData.error?.message || "Failed to fetch phone numbers";
        throw new ValidationError(`Meta phone fetch failed: ${msg}`);
      }

      const firstPhone = phoneData?.data?.[0];
      if (!firstPhone?.id) {
        throw new ValidationError(
          "No verified phone number found in your WhatsApp Business Account. " +
          "Please add and verify a phone number in Meta Business Manager first."
        );
      }

      phoneId = firstPhone.id;
      displayPhoneNumber = firstPhone.display_phone_number || null;
    }
  } catch (err) {
    if (err instanceof ValidationError) throw err;
    if (err.name === "AbortError") throw new InternalServerError("Meta API timed out.");
    throw new InternalServerError(`Phone number fetch failed: ${err.message}`);
  }

  // ── Step 4: Upsert config ───────────────────────────────────────────────
  await upsertWhatsappConfig(instituteId, {
    whatsappPhoneId: phoneId,
    whatsappAccessToken: userAccessToken,
    whatsappBusinessId: wabaId,
    displayPhoneNumber,
  });

  logger.info({ instituteId, wabaId, phoneId }, "[WhatsApp] Institute connected");

  return {
    connected: true,
    phoneNumber: maskPhone(displayPhoneNumber),
    wabaId,
    tokenExpired: false,
    tokenExpiredAt: null,
  };
}

/** Return connection status (connected + masked phone) for an institute. */
export async function getWhatsappSettings(instituteId) {
  const config = await findWhatsappConfig(instituteId);
  if (!config) {
    return { connected: false, phoneNumber: null };
  }
  return {
    connected: true,
    phoneNumber: maskPhone(config.displayPhoneNumber),
    wabaId: config.whatsappBusinessId,
    connectedAt: config.createdAt,
    tokenExpired: config.tokenExpiredAt != null,
    tokenExpiredAt: config.tokenExpiredAt,
  };
}

/** Disconnect WhatsApp Business for an institute (delete config row). */
export async function disconnectWhatsapp(instituteId) {
  await deleteWhatsappConfig(instituteId);
  logger.info({ instituteId }, "[WhatsApp] Institute disconnected");
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Exchange the Embedded Signup OAuth code for an access token.
 * Meta Embedded Signup (config_id) expects code + client credentials only — no redirect_uri.
 * See: https://developers.facebook.com/docs/whatsapp/embedded-signup/implementation/
 * Retry with the page redirect URI only once if Meta returns error 36008.
 */
async function exchangeOAuthCode(code, redirectUri) {
  const attempts = [];

  // 1. JS SDK officially requires empty string for redirect_uri. Try this first so it doesn't burn!
  attempts.push(() => requestOAuthToken(code, ""));
  attempts.push(() => requestOAuthTokenPost(code, ""));

  // 2. Exact page URI, plus variations for Meta's strict matching
  if (redirectUri) {
    const withoutSlash = redirectUri.endsWith("/") ? redirectUri.slice(0, -1) : redirectUri;
    const withSlash = withoutSlash + "/";
    
    attempts.push(() => requestOAuthToken(code, withoutSlash));
    attempts.push(() => requestOAuthTokenPost(code, withoutSlash));
    attempts.push(() => requestOAuthToken(code, withSlash));
    attempts.push(() => requestOAuthTokenPost(code, withSlash));

    try {
      const urlObj = new URL(redirectUri);
      attempts.push(() => requestOAuthToken(code, urlObj.origin));
      attempts.push(() => requestOAuthTokenPost(code, urlObj.origin));
      attempts.push(() => requestOAuthToken(code, urlObj.origin + "/"));
      attempts.push(() => requestOAuthTokenPost(code, urlObj.origin + "/"));
    } catch(e) {}
  }

  // 3. Fallbacks
  attempts.push(() => requestOAuthToken(code, null));
  attempts.push(() => requestOAuthTokenPost(code, null));

  let lastResult = null;

  for (const attempt of attempts) {
    const attemptName = attempt.name || attempt.toString();
    const result = await attempt();
    if (!result.error) {
      logger.info(`[WhatsApp] OAuth code exchanged successfully on attempt: ${attemptName}`);
      return result;
    }

    logger.warn({ attemptName, err: result.error }, "[WhatsApp] Token exchange attempt failed");
    lastResult = result;
    const isRedirectMismatch =
      result.error?.error_subcode === 36008 ||
      result.error?.message?.includes("redirect_uri");

    // Stop early on non-redirect errors (e.g. expired/used code)
    if (!isRedirectMismatch) return result;
  }

  return lastResult;
}

async function requestOAuthToken(code, redirectUri) {
  const tokenUrl = new URL(`${META_GRAPH_BASE}/oauth/access_token`);
  tokenUrl.searchParams.set("client_id", env.META_APP_ID);
  tokenUrl.searchParams.set("client_secret", env.META_APP_SECRET);
  tokenUrl.searchParams.set("code", code);
  tokenUrl.searchParams.set("grant_type", "authorization_code");
  if (redirectUri !== null && redirectUri !== undefined) {
    tokenUrl.searchParams.set("redirect_uri", redirectUri);
  }
  return metaGraphGet(tokenUrl.toString());
}

async function requestOAuthTokenPost(code, redirectUri) {
  const body = new URLSearchParams();
  body.set("client_id", env.META_APP_ID);
  body.set("client_secret", env.META_APP_SECRET);
  body.set("code", code);
  body.set("grant_type", "authorization_code");
  if (redirectUri !== null && redirectUri !== undefined) {
    body.set("redirect_uri", redirectUri);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), META_FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(`${META_GRAPH_BASE}/oauth/access_token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      signal: controller.signal,
    });
    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
}

async function metaGraphGet(url, timeoutMs = META_FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, { signal: controller.signal });
    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
}

function extractWabaFromGranularScopes(granularScopes) {
  if (!Array.isArray(granularScopes)) return null;

  for (const entry of granularScopes) {
    if (WABA_SCOPES.has(entry?.scope) && entry.target_ids?.length > 0) {
      return String(entry.target_ids[0]);
    }
  }

  return null;
}

/** Mask all but the last 4 digits of a phone number for safe display. */
function maskPhone(phone) {
  if (!phone) return null;
  return phone.replace(/\d(?=\d{4})/g, "*");
}
