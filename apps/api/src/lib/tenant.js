import { ValidationError } from "./errors.js";

export function requireInstituteId(user) {
  if (!user?.instituteId) {
    throw new ValidationError("User is not associated with an institute");
  }
  return user.instituteId;
}
