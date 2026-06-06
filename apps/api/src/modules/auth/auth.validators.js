import { loginSchema, registerSchema } from "@lincly/shared";
import { ValidationError } from "../../lib/errors.js";
import { parseSchema } from "../../lib/validation.js";

export const parseRegister = (body) => parseSchema(registerSchema, body);
export const parseLogin = (body) => parseSchema(loginSchema, body);

export function parseVerifyEmail(body) {
  const { email, otp } = body;
  if (!email || !otp) throw new ValidationError("Email and OTP are required");
  return { email, otp };
}

export function parseVerifyLoginOtp(body) {
  const { email, otp } = body;
  if (!email || !otp) throw new ValidationError("Email and OTP are required");
  return { email, otp };
}

export function parseForgotPassword(body) {
  const { email } = body;
  if (!email) throw new ValidationError("Email is required");
  return { email: email.toLowerCase().trim() };
}

export function parseVerifyForgotPasswordOtp(body) {
  const { email, otp } = body;
  if (!email || !otp) throw new ValidationError("Email and OTP are required");
  return { email: email.toLowerCase().trim(), otp };
}

export function parseResetPassword(body) {
  const { email, otp, newPassword } = body;
  if (!email || !otp || !newPassword) throw new ValidationError("Email, OTP, and new password are required");
  if (newPassword.length < 8) throw new ValidationError("Password must be at least 8 characters");
  return { email: email.toLowerCase().trim(), otp, newPassword };
}

export function parseChangePassword(body) {
  const { currentPassword, newPassword } = body;
  if (!currentPassword || !newPassword) throw new ValidationError("Current and new passwords are required");
  if (newPassword.length < 8) throw new ValidationError("New password must be at least 8 characters");
  return { currentPassword, newPassword };
}
