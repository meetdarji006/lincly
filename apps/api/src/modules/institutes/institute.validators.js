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

