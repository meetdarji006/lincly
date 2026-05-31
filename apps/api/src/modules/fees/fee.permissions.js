import { ForbiddenError } from "../../lib/errors.js";
import { isOwnerRole } from "../../lib/roles.js";

export function assertCanManageFees(user) {
  if (!isOwnerRole(user.role)) {
    throw new ForbiddenError("Only institute owners can manage fees");
  }
}
