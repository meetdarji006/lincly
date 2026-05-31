import { Resend } from "resend";
import { env } from "../config/env.js";
import { logger } from "../middleware/logger.js";

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

// Sender address — configure RESEND_FROM_EMAIL in your environment.
// Must be a verified domain/email in your Resend account.
const FROM_ADDRESS = env.RESEND_FROM_EMAIL ?? "Lincly <noreply@lincly.app>";


/**
 * Sends an OTP email via Resend.
 *
 * IMPORTANT: This function intentionally does NOT catch errors.
 * The caller (otp.js) is responsible for handling send failures —
 * including rolling back the OTP database record so the user isn't
 * silently locked out with a stored but un-received OTP.
 */
export async function sendOtpEmail(to, otp) {
  // In development, log the OTP to the console for easy testing.
  if (env.NODE_ENV === "development") {
    logger.info(`[Dev] OTP for ${to} is: ${otp}`);
  }

  if (!resend) {
    logger.warn(`[Email] Resend API key missing — skipping email to ${to}. Configure RESEND_API_KEY to enable email delivery.`);
    return { id: "dev-dummy-id" };
  }

  // Let this throw on failure — callers must handle it.
  const data = await resend.emails.send({
    from: FROM_ADDRESS,
    to: [to],
    subject: "Your Lincly Verification Code",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Verification Code</h2>
        <p>Your one-time password (OTP) is:</p>
        <h1 style="letter-spacing: 5px; color: #333;">${otp}</h1>
        <p>This code will expire in 10 minutes.</p>
        <p>If you did not request this code, please ignore this email.</p>
      </div>
    `,
  });

  return data;
}

/**
 * Sends a password reset OTP email via Resend.
 * Same rollback contract as sendOtpEmail — does NOT catch errors.
 */
export async function sendPasswordResetEmail(to, otp) {
  if (env.NODE_ENV === "development") {
    logger.info(`[Dev] Password reset OTP for ${to} is: ${otp}`);
  }

  if (!resend) {
    logger.warn(`[Email] Resend API key missing — skipping password reset email to ${to}. Configure RESEND_API_KEY to enable email delivery.`);
    return { id: "dev-dummy-id" };
  }

  const data = await resend.emails.send({
    from: FROM_ADDRESS,
    to: [to],
    subject: "Reset your Lincly password",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Password Reset Request</h2>
        <p>We received a request to reset the password for your Lincly account.</p>
        <p>Your one-time reset code is:</p>
        <h1 style="letter-spacing: 5px; color: #333;">${otp}</h1>
        <p>This code will expire in 10 minutes.</p>
        <p>If you did not request a password reset, you can safely ignore this email — your password will not change.</p>
      </div>
    `,
  });

  return data;
}

/**
 * Sends a support request email to the Lincly admin team.
 */
export async function sendSupportContactEmail({ fromEmail, fromName, message, mobile }) {
  if (!resend) {
    logger.warn(`[Email] Resend API key missing — skipping support contact email from ${fromEmail}.`);
    return { id: "dev-dummy-id" };
  }

  const data = await resend.emails.send({
    from: FROM_ADDRESS,
    to: ["meet.lincly@gmail.com"],
    subject: `Support Contact Request from ${fromName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; line-height: 1.6; color: #333;">
        <h2 style="border-bottom: 2px solid #eaeaea; padding-bottom: 10px; margin-bottom: 20px;">Lincly Support Ticket</h2>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 25px;">
          <tr>
            <td style="padding: 6px 0; font-weight: bold; width: 120px;">Name:</td>
            <td style="padding: 6px 0;">${fromName}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: bold;">Email:</td>
            <td style="padding: 6px 0;"><a href="mailto:${fromEmail}" style="color: #2563eb; text-decoration: none;">${fromEmail}</a></td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: bold;">Mobile/Contact:</td>
            <td style="padding: 6px 0;">${mobile || "Not provided"}</td>
          </tr>
        </table>
        
        <div style="background-color: #f8fafc; border-left: 4px solid #cbd5e1; border-radius: 4px; padding: 20px; margin-top: 10px; font-size: 14px;">
          <p style="margin: 0; font-weight: bold; color: #475569; margin-bottom: 8px;">Message:</p>
          <p style="margin: 0; white-space: pre-wrap; color: #1e293b;">${message}</p>
        </div>
      </div>
    `,
  });

  return data;
}

