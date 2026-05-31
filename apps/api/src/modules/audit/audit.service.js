import { requireInstituteId } from "../../lib/tenant.js";
import { paginatedResponse, parsePagination } from "../../lib/query-utils.js";
import { listAuditLogs } from "./audit.repository.js";

/** Valid entity types — used to reject garbage filter values early */
const VALID_ENTITY_TYPES = new Set([
  "student", "teacher", "batch", "batch.student", "batch.teacher", "batch.subject",
  "test", "test.marks", "assignment", "assignment.completion",
  "attendance", "fee", "material",
]);

export async function getAuditLogs({ user, query }) {
  const instituteId = requireInstituteId(user);
  const { page, limit, offset } = parsePagination(query);

  // Validate optional filters — ignore unknown values silently
  const entityType = query.entityType && VALID_ENTITY_TYPES.has(query.entityType)
    ? query.entityType
    : undefined;

  const actorId = query.actorId || undefined;
  const action  = query.action  || undefined;

  const from = query.from ? new Date(query.from) : undefined;
  const to   = query.to   ? new Date(query.to)   : undefined;

  const { rows, total } = await listAuditLogs({
    instituteId, entityType, actorId, action, from, to, limit, offset,
  });

  // Shape each row: pull actor into a nested object for cleaner API response
  const items = rows.map(({ actorId, actorEmail, actorRole, ...rest }) => ({
    ...rest,
    actor: { id: actorId, email: actorEmail, role: actorRole },
  }));

  return paginatedResponse(items, total, { page, limit });
}
