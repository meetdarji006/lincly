import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { UnauthorizedError } from "./errors.js";

const SECRET          = env.JWT_SECRET;
const EXPIRES_IN      = env.JWT_EXPIRES_IN;
const REFRESH_SECRET  = env.REFRESH_TOKEN_SECRET;
const REFRESH_EXPIRES_IN = env.REFRESH_TOKEN_EXPIRES_IN;

const JWT_ISSUER   = "lincly-api";
const JWT_AUDIENCE = "lincly-client";

/**
 * Signs an access token.
 * Embeds `type: "access"` so verifyAccessToken can reject refresh tokens
 * submitted as access tokens (token-confusion prevention).
 */
export function signAccessToken(payload) {
  return jwt.sign(
    { ...payload, type: "access" },
    SECRET,
    { expiresIn: EXPIRES_IN, issuer: JWT_ISSUER, audience: JWT_AUDIENCE }
  );
}

/**
 * Verifies an access token.
 * Throws UnauthorizedError if the token is a refresh token submitted as an access token.
 */
export function verifyAccessToken(token) {
  const decoded = jwt.verify(token, SECRET, {
    issuer:   JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
  if (decoded.type !== "access") {
    throw new UnauthorizedError("Invalid token type");
  }
  return decoded;
}

/**
 * Signs a refresh token.
 * Embeds `type: "refresh"` for symmetric token-confusion prevention.
 */
export function signRefreshToken(payload) {
  return jwt.sign(
    { ...payload, type: "refresh" },
    REFRESH_SECRET,
    { expiresIn: REFRESH_EXPIRES_IN, issuer: JWT_ISSUER, audience: JWT_AUDIENCE }
  );
}

/**
 * Verifies a refresh token.
 * Throws UnauthorizedError if the token is an access token submitted as a refresh token.
 */
export function verifyRefreshToken(token) {
  const decoded = jwt.verify(token, REFRESH_SECRET, {
    issuer:   JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
  if (decoded.type !== "refresh") {
    throw new UnauthorizedError("Invalid token type");
  }
  return decoded;
}

