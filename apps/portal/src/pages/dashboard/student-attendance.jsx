import { useAuthStore } from "@/stores/auth-store";
import { Navigate } from "react-router-dom";
import { ROLES } from "@lincly/shared/constants";
import MonthlyCalendar from "@/components/dashboard/MonthlyCalendar";
import { PageHeader } from "@lincly/ui-kit";

export default function StudentAttendancePage() {
  const user = useAuthStore((s) => s.user);

  if (user?.role === ROLES.TEACHER) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="space-y-8 animate-fade-in pb-24 lg:pb-0">
      <PageHeader
        title="Attendance"
        description="Track your monthly attendance and detailed logs."
      />

      <div className="grid gap-6 grid-cols-1 xl:grid-cols-2 items-start">
        <div>
          <MonthlyCalendar />
        </div>
      </div>
    </div>
  );
}
