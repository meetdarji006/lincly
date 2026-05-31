import { env } from "../config/env.js";

const isProduction = env.NODE_ENV === "production";

/** Shared cookie options to ensure set & clear use identical flags */
export const cookieOptions = {
  httpOnly: true,
  secure:   isProduction,
  sameSite: isProduction ? "none" : "lax",
  path:     "/", // LOW-02 FIX: explicit path ensures clearCookie removes the right cookie
};

/** Set httpOnly auth cookies on the response */
export function setAuthCookies(res, accessToken, refreshToken) {
  res.cookie("accessToken", accessToken, {
    ...cookieOptions,
    maxAge: 15 * 60 * 1000, // 15 minutes
  });

  res.cookie("refreshToken", refreshToken, {
    ...cookieOptions,
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  });
}

/** Clear both auth cookies from the response */
export function clearAuthCookies(res) {
  res.clearCookie("accessToken",  cookieOptions);
  res.clearCookie("refreshToken", cookieOptions);
}

