export function serializeBatchDetail(batch, students, teachers, subjects) {
  return {
    batch: {
      ...batch,
      students,
      teachers,
      subjects,
    },
  };
}

import { withoutPasswordHash } from "../../lib/serializers.js";

export { withoutPasswordHash };
