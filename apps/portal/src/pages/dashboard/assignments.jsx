import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";
import TeacherAssignmentsPage from "./teacher-assignments";
import StudentAssignmentsPage from "./student-assignments";

export default function AssignmentsPage() {
  const user = useAuthStore((s) => s.user);

  if (user?.role === ROLES.TEACHER) {
    return <TeacherAssignmentsPage />;
  }

  return <StudentAssignmentsPage />;
}
