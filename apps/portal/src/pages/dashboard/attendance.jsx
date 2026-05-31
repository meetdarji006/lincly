import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";
import TeacherAttendancePage from "./teacher-attendance";
import StudentAttendancePage from "./student-attendance";

export default function AttendancePage() {
  const user = useAuthStore((s) => s.user);

  if (user?.role === ROLES.TEACHER) {
    return <TeacherAttendancePage />;
  }

  return <StudentAttendancePage />;
}
