import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import ErrorBoundary from "@/components/ErrorBoundary";
import ProtectedRoute from "@/routes/protected-route";
import GuestRoute from "@/routes/guest-route";
import ToastContainer from "@/components/toast";
import AuthBootstrap from "@/components/AuthBootstrap";
import ScrollToTop from "@/components/ScrollToTop";
import NotFoundPage from "@/pages/not-found";

const PageFallback = () => (
  <div className="min-h-screen bg-black flex items-center justify-center text-white/40 text-sm">
    Loading…
  </div>
);

const LoginPage = lazy(() => import("@/pages/login"));
const LoginOtpPage = lazy(() => import("@/pages/login-otp"));
const ForgotPasswordPage = lazy(() => import("@/pages/forgot-password"));
const ForgotPasswordOtpPage = lazy(() => import("@/pages/forgot-password-otp"));
const ResetPasswordPage = lazy(() => import("@/pages/reset-password"));
const VerifyEmailPage = lazy(() => import("@/pages/verify-email"));
const Dashboard = lazy(() => import("@/pages/dashboard"));
const Overview = lazy(() => import("@/pages/dashboard/overview"));
const AttendancePage = lazy(() => import("@/pages/dashboard/attendance"));
const TestsPage = lazy(() => import("@/pages/dashboard/tests"));
const AssignmentsPage = lazy(() => import("@/pages/dashboard/assignments"));
const MaterialsPage = lazy(() => import("@/pages/dashboard/materials"));
const BatchAnalysis = lazy(() => import("@/pages/dashboard/batch-analysis"));
const TeacherStudentsPage = lazy(() => import("@/pages/dashboard/teacher-students"));

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ScrollToTop />
        <AuthBootstrap>
          <ToastContainer />
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<Navigate to="/login" replace />} />

              <Route element={<GuestRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/login/otp" element={<LoginOtpPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/forgot-password/otp" element={<ForgotPasswordOtpPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
              </Route>

              <Route path="/verify-email" element={<VerifyEmailPage />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<Dashboard />}>
                  <Route index element={<Overview />} />
                  <Route path="students" element={<TeacherStudentsPage />} />
                  <Route path="attendance" element={<AttendancePage />} />
                  <Route path="tests" element={<TestsPage />} />
                  <Route path="batches/:batchId/analysis" element={<BatchAnalysis />} />
                  <Route path="batches" element={<Navigate to="/dashboard" replace />} />
                  <Route path="assignments" element={<AssignmentsPage />} />
                  <Route path="materials" element={<MaterialsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </AuthBootstrap>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
