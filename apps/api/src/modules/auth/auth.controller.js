import { asyncHandler } from "../../lib/async-handler.js";
import { clearAuthCookies, setAuthCookies } from "../../lib/cookies.js";
import { success } from "../../lib/utils.js";
import { getMe as getMeService, login as loginService, logout as logoutService, refresh as refreshService, registerOwner as registerOwnerService, requestPasswordReset as forgotPasswordService, checkPasswordResetOtp as checkPasswordResetOtpService, resetPassword as resetPasswordService, verifyEmail as verifyEmailService, verifyLoginOtp as verifyLoginOtpService, resendVerificationOtp as resendVerificationOtpService, changePassword as changePasswordService } from "./auth.service.js";
import { parseForgotPassword, parseVerifyForgotPasswordOtp, parseLogin, parseRegister, parseResetPassword, parseVerifyEmail, parseVerifyLoginOtp, parseChangePassword } from "./auth.validators.js";

export const registerOwner = asyncHandler(async (req, res) => {
  const result = await registerOwnerService(parseRegister(req.body));
  if (result.existing) {
    return success(res, null, "If this email is not already registered, you will receive a verification code.", 201);
  }
  // No cookies set here — tokens are only issued after email verification + login OTP.
  return success(res, { user: result.user }, "Account created. Please verify your email to continue.", 201);
});


export const verifyEmail = asyncHandler(async (req, res) => {
  const result = await verifyEmailService(parseVerifyEmail(req.body));
  // Email verified — issue tokens immediately (no second OTP needed).
  setAuthCookies(res, result.accessToken, result.refreshToken);
  return success(res, { user: result.user }, "Email verified. You are now signed in.", 200);
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginService(parseLogin(req.body));
  if (result.emailNotVerified) {
    return res.status(403).json({
      success: false,
      error: {
        code: "EMAIL_NOT_VERIFIED",
        message: "Please verify your email before logging in. A verification code has been sent.",
        email: result.email,
      },
    });
  }
  // Credentials verified — OTP sent to email, second step required.
  return res.status(200).json({
    success: true,
    data: { otpRequired: true, email: result.email, role: result.role },
    message: "OTP sent to your email. Please verify to complete sign in.",
  });
});

export const verifyLoginOtp = asyncHandler(async (req, res) => {
  const result = await verifyLoginOtpService(parseVerifyLoginOtp(req.body));
  setAuthCookies(res, result.accessToken, result.refreshToken);
  return success(res, { user: result.user }, "Login successful", 200);
});

export const refresh = asyncHandler(async (req, res) => {
  const tokens = await refreshService(req.cookies.refreshToken);
  setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  return success(res, null, "Token refreshed", 200);
});

export const logout = asyncHandler(async (req, res) => {
  await logoutService(req.cookies.refreshToken);
  clearAuthCookies(res);
  return success(res, null, "Logged out successfully", 200);
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await getMeService(req.user.id);
  return success(res, { user });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await forgotPasswordService(parseForgotPassword(req.body).email);
  // Always respond with success — never reveal if the email exists.
  return success(res, null, "If this email is registered, a reset code has been sent.", 200);
});

export const verifyForgotPasswordOtp = asyncHandler(async (req, res) => {
  await checkPasswordResetOtpService(parseVerifyForgotPasswordOtp(req.body));
  return success(res, { valid: true }, "OTP verified successfully.", 200);
});

export const resetPassword = asyncHandler(async (req, res) => {
  await resetPasswordService(parseResetPassword(req.body));
  return success(res, null, "Password reset successfully. Please log in with your new password.", 200);
});

export const resendVerificationOtp = asyncHandler(async (req, res) => {
  const email = req.body?.email?.trim().toLowerCase();
  if (!email) {
    return res.status(400).json({ success: false, error: { message: "Email is required." } });
  }
  // Always respond with the same message — never reveal whether the email exists.
  await resendVerificationOtpService(email).catch(() => {});
  return success(res, null, "If this email is pending verification, a new code has been sent.", 200);
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = parseChangePassword(req.body);
  await changePasswordService({
    userId: req.user.id,
    currentPassword,
    newPassword,
  });
  return success(res, null, "Password changed successfully", 200);
});

