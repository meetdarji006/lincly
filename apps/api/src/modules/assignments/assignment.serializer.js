import { ROLES } from "@lincly/shared";

export function serializeAssignmentList(rows, completionsByAssignment, hasMore, page) {
  return {
    assignments: rows.map((row) => ({
      id: row.assignment.id,
      title: row.assignment.title,
      description: row.assignment.description,
      dueDate: row.assignment.dueDate,
      batchSubjectId: row.assignment.batchSubjectId,
      subjectName: row.subjectName,
      createdAt: row.assignment.createdAt,
      completions: completionsByAssignment.get(row.assignment.id) || [],
    })),
    hasMore,
    page,
  };
}

export function serializeAssignmentsForRole(result, user, studentId) {
  if (user.role !== ROLES.STUDENT) return result;

  return {
    ...result,
    assignments: result.assignments.map((assignment) => {
      const mine = assignment.completions.find(
        (completion) => String(completion.studentId) === String(studentId)
      );
      return {
        ...assignment,
        isDone: mine ? mine.isDone : false,
      };
    }),
  };
}

export function groupCompletionsByAssignment(completions) {
  const grouped = new Map();
  for (const completion of completions) {
    const list = grouped.get(completion.assignmentId) || [];
    list.push({ studentId: completion.studentId, isDone: completion.isDone });
    grouped.set(completion.assignmentId, list);
  }
  return grouped;
}
