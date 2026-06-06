import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.js";
import { forgotPasswordLimiter, loginLimiter, registerLimiter, refreshLimiter, verifyLimiter } from "../../middleware/rate-limiter.js";
import { forgotPassword, verifyForgotPasswordOtp, getMe, login, logout, refresh, registerOwner, resetPassword, verifyEmail, verifyLoginOtp, resendVerificationOtp, changePassword } from "./auth.controller.js";

export const authRouter = Router();

authRouter.post("/register", registerLimiter, registerOwner);
authRouter.post("/verify", verifyLimiter, verifyEmail);
authRouter.post("/resend-otp", verifyLimiter, resendVerificationOtp);
authRouter.post("/login", loginLimiter, login);
authRouter.post("/login/verify-otp", verifyLimiter, verifyLoginOtp);
authRouter.post("/forgot-password", forgotPasswordLimiter, forgotPassword);
authRouter.post("/forgot-password/verify-otp", verifyLimiter, verifyForgotPasswordOtp);
authRouter.post("/reset-password", verifyLimiter, resetPassword);
authRouter.post("/refresh", refreshLimiter, refresh);
authRouter.post("/change-password", authMiddleware, changePassword);
authRouter.post("/logout", logout);
authRouter.get("/me", authMiddleware, getMe);
