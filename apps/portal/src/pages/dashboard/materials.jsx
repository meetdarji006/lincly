import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";
import TeacherMaterialsPage from "./teacher-materials";
import StudentMaterialsPage from "./student-materials";

export default function MaterialsPage() {
  const user = useAuthStore((s) => s.user);

  if (user?.role === ROLES.TEACHER) {
    return <TeacherMaterialsPage />;
  }

  return <StudentMaterialsPage />;
}
