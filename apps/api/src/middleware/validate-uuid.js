import { ValidationError } from "../lib/errors.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isValidUUID = (id) => UUID_RE.test(id);

export const validateUUIDParam = (req, res, next, val, name) => {
  if (val && !isValidUUID(val)) {
    return next(new ValidationError(`Invalid ${name} format (must be UUID)`));
  }
  next();
};
