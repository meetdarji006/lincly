import { ValidationError } from "../../lib/errors.js";

export function parseCreateInstitute(body) {
  const name = body?.name?.trim();
  if (!name) throw new ValidationError("Institute name is required");
  return {
    name,
    domain: body.domain || null,
    ownerName: body.ownerName || null,
    ownerPassword: body.ownerPassword || null,
  };
}

/**
 * Fix #8: Server-side validation for the public student join-by-invite endpoint.
 * Enforces required fields and reasonable length limits before anything hits the DB.
 */
export function parseJoinInstitute(body) {
  const name = body?.name?.trim();
  if (!name || name.length < 2 || name.length > 100)
    throw new ValidationError("Full name must be between 2 and 100 characters.");

  const email = body?.email?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new ValidationError("A valid email address is required.");

  const password = body?.password;
  if (!password || password.length < 8 || password.length > 128)
    throw new ValidationError("Password must be between 8 and 128 characters.");

  const phone = body?.phone?.trim();
  if (!phone || phone.length < 7 || phone.length > 20)
    throw new ValidationError("A valid phone number is required.");

  const batchId = body?.batchId?.trim();
  if (!batchId) throw new ValidationError("Batch selection is required.");

  return {
    name,
    email,
    password,
    phone,
    batchId,
    parentName: body?.parentName?.trim()?.slice(0, 100) || null,
    parentPhone: body?.parentPhone?.trim()?.slice(0, 20) || null,
    standard: body?.standard?.trim()?.slice(0, 50) || null,
  };
}
