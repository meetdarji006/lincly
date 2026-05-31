import { apiClient } from "@/lib/axios";

// ─── WhatsApp Business Integration ───────────────────────────────────────────

/**
 * GET /api/integrations/whatsapp/settings
 * Returns { connected: boolean, phoneNumber: string|null, wabaId?: string }
 */
export const getWhatsappSettingsAPI = async () => {
  const response = await apiClient.get("/integrations/whatsapp/settings");
  return response.data;
};

/**
 * POST /api/integrations/whatsapp/connect
 * @param {string} code — OAuth code from Meta Embedded Signup popup
 * @param {string} [wabaId] — WABA ID from WA_EMBEDDED_SIGNUP postMessage (optional)
 * @param {string} [phoneNumberId] — Phone Number ID from WA_EMBEDDED_SIGNUP postMessage (optional)
 */
export const connectWhatsappAPI = async (code, signupHints = null) => {
  const body = { code };
  if (signupHints?.waba_id) body.wabaId = signupHints.waba_id;
  if (signupHints?.phone_number_id) body.phoneNumberId = signupHints.phone_number_id;
  if (signupHints?.redirect_uri) body.redirectUri = signupHints.redirect_uri;

  const response = await apiClient.post("/integrations/whatsapp/connect", body);
  return response.data;
};

/**
 * DELETE /api/integrations/whatsapp/disconnect
 * Removes custom WhatsApp credentials for the institute.
 */
export const disconnectWhatsappAPI = async () => {
  const response = await apiClient.delete("/integrations/whatsapp/disconnect");
  return response.data;
};

// ─── Institute Custom Branding ────────────────────────────────────────────────

/**
 * PATCH /api/institutes/branding
 * Multipart form with optional 'file' (logo) + brandColor + tagline fields.
 * @param {FormData} formData
 */
export const updateBrandingAPI = async (formData) => {
  const response = await apiClient.patch("/institutes/branding", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};
