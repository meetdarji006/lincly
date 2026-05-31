import { withoutPasswordHash } from "../../lib/serializers.js";

export { withoutPasswordHash };

export function tokenPayload(user) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    instituteId: user.instituteId,
    tv: user.tokenVersion ?? 0,
  };
}
