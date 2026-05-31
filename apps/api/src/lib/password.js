import bcrypt from "bcryptjs";
import { ValidationError } from "./errors.js";

const SALT_ROUNDS = 10;

/**
 * bcrypt silently truncates input beyond 72 bytes.
 * Reject passwords that are too long before hashing to prevent a subtle
 * security issue where two different passwords produce the same hash.
 */
const MAX_PASSWORD_BYTES = 72;

export async function hashPassword(password) {
  if (Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
    throw new ValidationError(
      `Password must not exceed ${MAX_PASSWORD_BYTES} characters.`
    );
  }
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}