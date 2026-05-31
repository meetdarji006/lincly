import { env } from "../config/env.js";
import { findWhatsappConfig, markWhatsappTokenExpired } from "../modules/integrations/whatsapp.repository.js";
import { logger } from "../middleware/logger.js";

const META_GRAPH_BASE = "https://graph.facebook.com/v21.0";

/**
 * Resolve the WhatsApp phone ID and access token to use for a given institute.
 * - If the institute has connected their own WABA → use their credentials
 * - Otherwise fall back to the global Lincly shared number
 *
 * @param {string} instituteId
 * @returns {{ phoneId: string, token: string, isCustom: boolean }}
 */
export async function resolveWhatsappCredentials(instituteId) {
  if (instituteId) {
    const config = await findWhatsappConfig(instituteId);
    if (config?.whatsappPhoneId && config?.whatsappAccessToken) {
      return {
        phoneId:  config.whatsappPhoneId,
        token:    config.whatsappAccessToken,
        isCustom: true,
      };
    }
  }

  return {
    phoneId:  env.GLOBAL_WHATSAPP_PHONE_ID,
    token:    env.GLOBAL_WHATSAPP_ACCESS_TOKEN,
    isCustom: false,
  };
}

/**
 * Send a WhatsApp template message via the Meta Cloud API.
 *
 * @param {object} options
 * @param {string}   options.to           — Recipient phone number with country code (e.g. "919876543210")
 * @param {string}   options.templateName — Approved template name in your WABA
 * @param {string}   options.languageCode — Template language (default: "en_US")
 * @param {Array}    options.components   — Template component parameters (body/header/button)
 * @param {string}   options.instituteId  — Used to resolve per-institute credentials
 */
export async function sendWhatsappTemplate({
  to,
  templateName,
  languageCode = "en_US",
  components   = [],
  instituteId,
}) {
  const { phoneId, token } = await resolveWhatsappCredentials(instituteId);

  if (!phoneId || !token) {
    logger.warn({ instituteId }, "[WhatsApp] No credentials available, skipping message send");
    return { sent: false, reason: "no_credentials" };
  }

  const payload = {
    messaging_product: "whatsapp",
    to,
    type: "template",
    template: {
      name:     templateName,
      language: { code: languageCode },
      ...(components.length > 0 && { components }),
    },
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const res = await fetch(`${META_GRAPH_BASE}/${phoneId}/messages`, {
      method:  "POST",
      signal:  controller.signal,
      headers: {
        "Content-Type":  "application/json",
        "Authorization": `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok || data.error) {
      // 190 = invalid/expired token — log prominently, mark in DB, do NOT throw (non-critical)
      if (data.error?.code === 190) {
        logger.error({ instituteId, phoneId, err: data.error }, "[WhatsApp] Token expired or revoked");
        if (instituteId) {
          markWhatsappTokenExpired(instituteId).catch((e) =>
            logger.warn({ e }, "[WhatsApp] Failed to mark token expired")
          );
        }
        return { sent: false, reason: "token_revoked" };
      }
      logger.warn({ instituteId, phoneId, err: data.error }, "[WhatsApp] Send failed");
      return { sent: false, reason: data.error?.message || "send_failed" };
    }

    logger.info({ instituteId, to, templateName, msgId: data.messages?.[0]?.id }, "[WhatsApp] Message sent");
    return { sent: true, messageId: data.messages?.[0]?.id };
  } catch (err) {
    if (err.name === "AbortError") {
      logger.warn({ instituteId, to }, "[WhatsApp] Send timed out");
      return { sent: false, reason: "timeout" };
    }
    logger.error({ err, instituteId, to }, "[WhatsApp] Unexpected send error");
    return { sent: false, reason: err.message };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Send a WhatsApp image message (Media Message) via Meta Cloud API.
 *
 * @param {object} options
 * @param {string}   options.to          — Recipient phone number with country code (e.g. "919876543210")
 * @param {string}   options.imageUrl    — High-resolution image link
 * @param {string}   options.caption     — Optional text caption below the image
 * @param {string}   options.instituteId — Used to resolve credentials
 */
export async function sendWhatsappImage({
  to,
  imageUrl,
  caption = "",
  instituteId,
}) {
  const { phoneId, token } = await resolveWhatsappCredentials(instituteId);

  if (!phoneId || !token) {
    logger.warn({ instituteId }, "[WhatsApp] No credentials available, skipping image send");
    return { sent: false, reason: "no_credentials" };
  }

  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    type: "image",
    image: {
      link: imageUrl,
      ...(caption && { caption }),
    },
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const res = await fetch(`${META_GRAPH_BASE}/${phoneId}/messages`, {
      method:  "POST",
      signal:  controller.signal,
      headers: {
        "Content-Type":  "application/json",
        "Authorization": `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok || data.error) {
      if (data.error?.code === 190) {
        logger.error({ instituteId, phoneId, err: data.error }, "[WhatsApp] Token expired or revoked");
        if (instituteId) {
          markWhatsappTokenExpired(instituteId).catch((e) =>
            logger.warn({ e }, "[WhatsApp] Failed to mark token expired")
          );
        }
        return { sent: false, reason: "token_revoked" };
      }
      logger.warn({ instituteId, phoneId, err: data.error }, "[WhatsApp] Image send failed");
      return { sent: false, reason: data.error?.message || "send_failed" };
    }

    logger.info({ instituteId, to, msgId: data.messages?.[0]?.id }, "[WhatsApp] Image message sent");
    return { sent: true, messageId: data.messages?.[0]?.id };
  } catch (err) {
    if (err.name === "AbortError") {
      logger.warn({ instituteId, to }, "[WhatsApp] Image send timed out");
      return { sent: false, reason: "timeout" };
    }
    logger.error({ err, instituteId, to }, "[WhatsApp] Unexpected image send error");
    return { sent: false, reason: err.message };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Send a standard WhatsApp text message via Meta Cloud API.
 *
 * @param {object} options
 * @param {string}   options.to          — Recipient phone number with country code (e.g. "919876543210")
 * @param {string}   options.body        — Text message content
 * @param {string}   options.instituteId — Used to resolve credentials
 */
export async function sendWhatsappText({
  to,
  body,
  instituteId,
}) {
  const { phoneId, token } = await resolveWhatsappCredentials(instituteId);

  if (!phoneId || !token) {
    logger.warn({ instituteId }, "[WhatsApp] No credentials available, skipping text send");
    return { sent: false, reason: "no_credentials" };
  }

  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    type: "text",
    text: {
      body,
    },
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const res = await fetch(`${META_GRAPH_BASE}/${phoneId}/messages`, {
      method:  "POST",
      signal:  controller.signal,
      headers: {
        "Content-Type":  "application/json",
        "Authorization": `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok || data.error) {
      if (data.error?.code === 190) {
        logger.error({ instituteId, phoneId, err: data.error }, "[WhatsApp] Token expired or revoked");
        if (instituteId) {
          markWhatsappTokenExpired(instituteId).catch((e) =>
            logger.warn({ e }, "[WhatsApp] Failed to mark token expired")
          );
        }
        return { sent: false, reason: "token_revoked" };
      }
      logger.warn({ instituteId, phoneId, err: data.error }, "[WhatsApp] Text send failed");
      return { sent: false, reason: data.error?.message || "send_failed" };
    }

    logger.info({ instituteId, to, msgId: data.messages?.[0]?.id }, "[WhatsApp] Text message sent");
    return { sent: true, messageId: data.messages?.[0]?.id };
  } catch (err) {
    if (err.name === "AbortError") {
      logger.warn({ instituteId, to }, "[WhatsApp] Text send timed out");
      return { sent: false, reason: "timeout" };
    }
    logger.error({ err, instituteId, to }, "[WhatsApp] Unexpected text send error");
    return { sent: false, reason: err.message };
  } finally {
    clearTimeout(timeout);
  }
}


