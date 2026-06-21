import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import ErrorBoundary from "@/components/ErrorBoundary";
import ProtectedRoute from "@/routes/protected-route";
import GuestRoute from "@/routes/guest-route";
import ToastContainer from "@/components/toast";
import AuthBootstrap from "@/components/AuthBootstrap";
import ScrollToTop from "@/components/ScrollToTop";

const PageFallback = () => (
  <div className="min-h-screen bg-black flex items-center justify-center text-white/40 text-sm">
    Loading…
  </div>
);

const LandingPage = lazy(() => import("@/pages/landing"));
const LoginPage = lazy(() => import("@/pages/login"));
const LoginOtpPage = lazy(() => import("@/pages/login-otp"));
const RegisterPage = lazy(() => import("@/pages/register"));
const ForgotPasswordPage = lazy(() => import("@/pages/forgot-password"));
const ForgotPasswordOtpPage = lazy(() => import("@/pages/forgot-password-otp"));
const ResetPasswordPage = lazy(() => import("@/pages/reset-password"));
const VerifyEmailPage = lazy(() => import("@/pages/verify-email"));
const Dashboard = lazy(() => import("@/pages/dashboard"));
const OnboardingPage = lazy(() => import("@/pages/onboarding"));
const NotFoundPage = lazy(() => import("@/pages/not-found"));
const Overview = lazy(() => import("@/pages/dashboard/overview"));
const BatchesList = lazy(() => import("@/pages/dashboard/batches"));
const BatchDetail = lazy(() => import("@/pages/dashboard/batch-detail"));
const TeachersList = lazy(() => import("@/pages/dashboard/teachers"));
const StudentsList = lazy(() => import("@/pages/dashboard/students"));
const FeesPage = lazy(() => import("@/pages/dashboard/fees"));
const BatchAnalysis = lazy(() => import("@/pages/dashboard/batch-analysis"));
const BillingPage = lazy(() => import("@/pages/dashboard/billing"));
const PricingPage = lazy(() => import("@/pages/pricing"));
const AuditPage = lazy(() => import("@/pages/dashboard/audit"));
const IntegrationsPage = lazy(() => import("@/pages/dashboard/integrations"));
const ContactPage = lazy(() => import("@/pages/dashboard/contact"));
const TermsPage = lazy(() => import("@/pages/terms"));
const PrivacyPage = lazy(() => import("@/pages/privacy"));
const RefundPage = lazy(() => import("@/pages/refund"));
const PublicContactPage = lazy(() => import("@/pages/contact"));
const JoinPage = lazy(() => import("@/pages/join"));

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ScrollToTop />
        <AuthBootstrap>
          <ToastContainer />
          <Analytics />
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route element={<GuestRoute />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/login/otp" element={<LoginOtpPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/forgot-password/otp" element={<ForgotPasswordOtpPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/join/:code" element={<JoinPage />} />
              </Route>

              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/refund" element={<RefundPage />} />
              <Route path="/contact" element={<PublicContactPage />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/onboarding" element={<OnboardingPage />} />
                <Route path="/dashboard" element={<Dashboard />}>
                  <Route index element={<Overview />} />
                  <Route path="batches" element={<BatchesList />} />
                  <Route path="batches/:batchId/*" element={<BatchDetail />} />
                  <Route path="batches/:batchId/analysis" element={<BatchAnalysis />} />
                  <Route path="teachers" element={<TeachersList />} />
                  <Route path="students" element={<StudentsList />} />
                  <Route path="fees" element={<FeesPage />} />
                  <Route path="billing" element={<BillingPage />} />
                  <Route path="audit" element={<AuditPage />} />
                  <Route path="integrations" element={<IntegrationsPage />} />
                  <Route path="contact" element={<ContactPage />} />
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
