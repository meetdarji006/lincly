import { ValidationError } from "./errors.js";

export function parseSchema(schema, payload) {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) throw new ValidationError(parsed.error.errors[0].message);
  return parsed.data;
}
