import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";
import TeacherTestsPage from "./teacher-tests";
import StudentTestsPage from "./student-tests";

export default function TestsPage() {
  const user = useAuthStore((s) => s.user);

  if (user?.role === ROLES.TEACHER) {
    return <TeacherTestsPage />;
  }

  return <StudentTestsPage />;
}
