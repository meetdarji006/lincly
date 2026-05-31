import { useAuthStore } from "@/stores/auth-store";
import { Navigate } from "react-router-dom";
import { ROLES } from "@lincly/shared/constants";
import MonthlyCalendar from "@/components/dashboard/MonthlyCalendar";

export default function StudentAttendancePage() {
  const user = useAuthStore((s) => s.user);

  if (user?.role === ROLES.TEACHER) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="space-y-8 animate-fade-in-up pb-24 lg:pb-0">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
          Attendance
        </h1>
        <p className="hidden sm:block text-white/40 mt-1.5 text-sm leading-relaxed max-w-xl">
          Track your monthly attendance and detailed logs.
        </p>
      </div>

      <div className="grid gap-6 grid-cols-1 xl:grid-cols-2 items-start">
        <div>
          <MonthlyCalendar />
        </div>
      </div>
    </div>
  );
}
