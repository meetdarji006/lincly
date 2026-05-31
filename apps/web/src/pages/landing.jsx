import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LinclyLogo } from "@lincly/ui-kit";
import {
  ArrowRight, Check, Users, BookOpen, Wallet,
  BarChart3, ClipboardCheck, BookMarked, FileText,
  TrendingUp, ChevronDown, ArrowUpRight
} from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import Navbar from "@/components/Navbar";
import LandingPricing from "@/components/landing/LandingPricing";

// ─── Reusable section label ───────────────────────────────────────────────────
function Label({ children }) {
  return (
    <span className="inline-block text-xs font-semibold uppercase tracking-[0.15em] text-white/40 mb-4">
      {children}
    </span>
  );
}

// ─── Minimal feature card (bento) ────────────────────────────────────────────
function FeatureCard({ icon: Icon, title, desc }) {
  return (
    <div className="group p-6 rounded-2xl border border-white/8 bg-white/[0.02] hover:bg-white/[0.04] hover:border-white/12 transition-all duration-300">
      <div className="w-9 h-9 rounded-xl bg-white/6 border border-white/8 flex items-center justify-center mb-5 group-hover:border-white/15 transition-colors">
        <Icon size={16} className="text-white/60" />
      </div>
      <h3 className="text-sm font-semibold text-white mb-2">{title}</h3>
      <p className="text-sm text-white/40 leading-relaxed font-light">{desc}</p>
    </div>
  );
}

// ─── Dashboard Mockup ─────────────────────────────────────────────────────────
function DashboardMockup() {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0c0c0c] overflow-hidden shadow-[0_32px_64px_rgba(0,0,0,0.6)]">
      {/* Window chrome */}
      <div className="h-10 border-b border-white/6 flex items-center px-4 gap-2 bg-white/[0.02]">
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
          <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
          <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
        </div>
        <div className="flex-1 flex justify-center">
          <div className="h-5 w-40 rounded-md bg-white/5 flex items-center justify-center px-3">
            <span className="text-[10px] text-white/20">app.lincly.in/dashboard</span>
          </div>
        </div>
      </div>
      {/* App layout */}
      <div className="flex" style={{ height: 360 }}>
        {/* Sidebar */}
        <div className="hidden sm:flex w-48 border-r border-white/6 p-4 flex-col gap-1 shrink-0 bg-[#080808]">
          <div className="flex items-center gap-2 mb-5 px-1">
            <span className="text-xs font-semibold text-white/70">Acme Tuition</span>
          </div>
          {[
            { icon: BarChart3, label: "Overview", active: true },
            { icon: BookOpen, label: "Batches" },
            { icon: Users, label: "Students" },
            { icon: ClipboardCheck, label: "Attendance" },
            { icon: Wallet, label: "Fees" },
          ].map((item) => (
            <div
              key={item.label}
              className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs transition-colors ${item.active
                ? "bg-white/8 text-white font-medium"
                : "text-white/30"
                }`}
            >
              <item.icon size={13} />
              {item.label}
            </div>
          ))}
        </div>
        {/* Main */}
        <div className="flex-1 p-4 sm:p-5 overflow-hidden bg-[#0a0a0a]">
          <div className="flex items-center justify-between mb-4 sm:mb-5">
            <div>
              <p className="text-sm font-semibold text-white">Overview</p>
              <p className="text-[10px] text-white/30 mt-0.5">May 2026 · Acme Tuition</p>
            </div>
          </div>
          {/* Stat cards */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-4">
            {[
              { label: "Students", value: "248", change: "+12" },
              { label: "Attendance", value: "91%", change: "+3%" },
              { label: "Fees Due", value: "₹42k", change: "-8%" },
            ].map((s) => (
              <div key={s.label} className="p-2 sm:p-3 rounded-xl border border-white/6 bg-white/[0.02]">
                <p className="text-[8px] sm:text-[9px] text-white/30 uppercase tracking-wider mb-1.5 truncate">{s.label}</p>
                <p className="text-base sm:text-lg font-semibold text-white leading-none">{s.value}</p>
                <p className="text-[8px] sm:text-[9px] text-white/30 mt-1 truncate">{s.change} this month</p>
              </div>
            ))}
          </div>
          {/* Batch list */}
          <div className="rounded-xl border border-white/6 overflow-hidden">
            <div className="px-3 py-2 border-b border-white/6 bg-white/[0.01]">
              <p className="text-[10px] font-medium text-white/40">Active Batches</p>
            </div>
            {[
              { name: "Physics Std 12", students: 45, time: "9:00 AM" },
              { name: "Maths Foundation", students: 62, time: "11:30 AM" },
              { name: "Chemistry Crash", students: 28, time: "2:00 PM" },
            ].map((b) => (
              <div key={b.name} className="flex items-center justify-between px-3 py-2.5 border-b border-white/4 last:border-0">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-md bg-white/6 flex items-center justify-center">
                    <BookOpen size={9} className="text-white/40" />
                  </div>
                  <div>
                    <p className="text-[10px] font-medium text-white/80">{b.name}</p>
                    <p className="text-[9px] text-white/30">{b.students} students</p>
                  </div>
                </div>
                <span className="text-[9px] text-white/30">{b.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Attendance Mockup ────────────────────────────────────────────────────────
function AttendanceMockup() {
  const students = [
    { initials: "RJ", name: "Rahul Jain", present: true },
    { initials: "SK", name: "Sneha Kapoor", present: false },
    { initials: "AM", name: "Arjun Mehta", present: true },
    { initials: "PD", name: "Priya Desai", present: true },
    { initials: "KS", name: "Kiran Shah", present: false },
  ];
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0c0c0c] overflow-hidden shadow-[0_32px_64px_rgba(0,0,0,0.6)]">
      <div className="h-10 border-b border-white/6 flex items-center px-4 gap-2 bg-white/[0.02]">
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
          <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
          <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
        </div>
        <div className="ml-3 text-[10px] text-white/25">Physics Std 12 · Attendance</div>
      </div>
      <div className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm font-semibold text-white">Mark Attendance</p>
            <p className="text-[10px] text-white/30 mt-0.5">28 May 2026 · 45 students</p>
          </div>
          <div className="flex items-center gap-2 text-[10px]">
            <span className="px-2 py-1 rounded-md bg-white/6 text-white/50">3 present</span>
            <span className="px-2 py-1 rounded-md bg-white/4 text-white/30">2 absent</span>
          </div>
        </div>
        <div className="space-y-2">
          {students.map((s) => (
            <div key={s.name} className="flex items-center justify-between p-3 rounded-xl border border-white/6 bg-white/[0.01]">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-full bg-white/8 flex items-center justify-center text-[10px] font-semibold text-white/60">
                  {s.initials}
                </div>
                <span className="text-xs text-white/70">{s.name}</span>
              </div>
              <div className={`px-2.5 py-1 rounded-lg text-[10px] font-medium ${s.present ? "bg-white/8 text-white/60" : "bg-white/4 text-white/25"
                }`}>
                {s.present ? "Present" : "Absent"}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Fee Mockup ───────────────────────────────────────────────────────────────
function FeeMockup() {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0c0c0c] overflow-hidden shadow-[0_32px_64px_rgba(0,0,0,0.6)]">
      <div className="h-10 border-b border-white/6 flex items-center px-4 gap-2 bg-white/[0.02]">
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
          <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
          <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
        </div>
        <div className="ml-3 text-[10px] text-white/25">Fee Management</div>
      </div>
      <div className="p-5">
        <div className="mb-5 p-4 rounded-xl border border-white/8 bg-white/[0.02]">
          <p className="text-[10px] text-white/30 mb-1">Total this month</p>
          <p className="text-2xl font-bold text-white">₹3,84,000</p>
          <div className="mt-3 w-full h-1.5 bg-white/6 rounded-full overflow-hidden">
            <div className="h-full bg-white/40 rounded-full" style={{ width: "78%" }} />
          </div>
          <div className="flex justify-between mt-1.5">
            <span className="text-[9px] text-white/30">78% collected</span>
            <span className="text-[9px] text-white/20">₹84k pending</span>
          </div>
        </div>
        <div className="space-y-2">
          {[
            { name: "Rahul Jain", amount: "₹3,500", status: "Paid", color: "text-white/60 bg-white/8" },
            { name: "Sneha Kapoor", amount: "₹3,500", status: "Pending", color: "text-white/30 bg-white/4" },
            { name: "Arjun Mehta", amount: "₹4,200", status: "Paid", color: "text-white/60 bg-white/8" },
            { name: "Priya Desai", amount: "₹3,500", status: "Overdue", color: "text-white/25 bg-white/[0.02]" },
          ].map((f) => (
            <div key={f.name} className="flex items-center justify-between px-3 py-2.5 rounded-lg border border-white/5">
              <div>
                <p className="text-[10px] font-medium text-white/70">{f.name}</p>
                <p className="text-[9px] text-white/30 mt-0.5">{f.amount}</p>
              </div>
              <span className={`text-[9px] font-medium px-2 py-1 rounded-md ${f.color}`}>{f.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Landing Page ─────────────────────────────────────────────────────────────
export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  // Redirect PWA standalone users immediately away from public landing to authentication
  useEffect(() => {
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (isStandalone) {
      navigate(isAuthenticated ? "/dashboard" : "/login", { replace: true });
    }
  }, [navigate, isAuthenticated]);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);



  const FAQS = [
    { q: "Do I need a credit card to start?", a: "No. The Free plan needs no payment details. You only pay when you choose to upgrade." },
    { q: "Can I add more teachers later?", a: "Yes. Upgrade at any time to add more teacher accounts. Your existing data is never affected." },
    { q: "Is student data secure?", a: "All data is encrypted in transit (TLS) and at rest. We never share your data with third parties." },
    // { q: "What happens when I hit my plan limit?", a: "You'll see a clear upgrade prompt. No data is lost — you just can't add new students/teachers until you upgrade." },
  ];

  return (
    <div className="min-h-screen bg-[#080808] text-white font-sans antialiased">

      {/* ─── Navbar ─────────────────────────────────────────────────── */}
      <Navbar />

      {/* ─── Hero ──────────────────────────────────────────────────────── */}
      <section className="pt-36 pb-16 px-6 relative overflow-hidden">
        {/* Ambient glow */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[700px] h-[400px] rounded-full bg-white/[0.03] blur-[120px]" />
        </div>

        <div className="max-w-6xl mx-auto relative z-10">
          <div className="max-w-3xl mb-14">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/[0.04] text-xs text-white/50 mb-8">
              <span className="w-1.5 h-1.5 rounded-full bg-white/60 animate-pulse" />
              Built for coaching institutes in India
            </div>

            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-[-0.03em] leading-[1.05] mb-6 text-white">
              Manage your institute,<br />
              <span className="text-white/35">without the chaos.</span>
            </h1>

            <p className="text-lg text-white/45 font-light leading-relaxed max-w-xl mb-10">
              Lincly brings students, batches, attendance, tests, and fees into one clean workspace.
              Stop juggling spreadsheets.
            </p>

            <div className="flex items-center gap-3 flex-wrap">
              <Link
                to="/register"
                className="h-11 px-6 rounded-xl bg-white text-black text-sm font-semibold flex items-center gap-2 hover:bg-white/90 transition-all"
              >
                Start for free
                <ArrowRight size={15} />
              </Link>
              <a
                href="#features"
                className="h-11 px-6 rounded-xl border border-white/10 text-white/60 text-sm font-medium flex items-center gap-2 hover:bg-white/5 hover:text-white transition-all"
              >
                See features
              </a>
            </div>

            <p className="text-xs text-white/25 mt-5">Free forever for small institutes · No credit card needed</p>
          </div>

          {/* Dashboard preview */}
          <DashboardMockup />
        </div>
      </section>

      {/* ─── Stats bar ─────────────────────────────────────────────────── */}
      <section className="border-t border-b border-white/6 py-10 px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { value: "50+", label: "Institutes using Lincly" },
            { value: "2k+", label: "Students managed" },
            // { value: "₹2Cr+", label: "Fees tracked" },
            { value: "99.9%", label: "Platform uptime" },
          ].map((s) => (
            <div key={s.label}>
              <p className="text-3xl font-bold text-white tracking-tight">{s.value}</p>
              <p className="text-sm text-white/35 font-light mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ─── Features bento ────────────────────────────────────────────── */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="mb-14">
            <Label>Features</Label>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Everything your institute needs.
            </h2>
            <p className="text-white/40 font-light mt-3 max-w-lg">
              Every feature is purpose-built for how coaching institutes actually work — not adapted from generic software.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <FeatureCard
              icon={BookOpen}
              title="Batch Management"
              desc="Create and organise batches by subject or standard. Assign teachers and track active students per batch."
            />
            <FeatureCard
              icon={ClipboardCheck}
              title="Attendance Tracking"
              desc="Mark daily attendance per batch. See monthly consistency reports and identify drop-off patterns early."
            />
            <FeatureCard
              icon={Wallet}
              title="Fee Management"
              desc="Track who has paid, who hasn't, and by how much. Maintain a clear ledger per student."
            />
            <FeatureCard
              icon={FileText}
              title="Tests & Marks"
              desc="Create tests, enter marks, and instantly compare student performance across batches."
            />
            <FeatureCard
              icon={BookMarked}
              title="Assignments"
              desc="Assign homework per batch, track submissions, and manage completion status from one screen."
            />
            <FeatureCard
              icon={TrendingUp}
              title="Performance Analytics"
              desc="Batch-level analytics on attendance rate and test performance. Understand what's working."
            />
          </div>
        </div>
      </section>

      {/* ─── Feature Row 1: Batch management ───────────────────────────── */}
      <section className="py-20 px-6 border-t border-white/5">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div>
            <Label>Batches</Label>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-5">
              All your classes,<br />one clean view.
            </h2>
            <p className="text-white/45 font-light leading-relaxed mb-8">
              Create batches, assign teachers, and add students. See each batch's schedule,
              student count, and recent activity at a glance — without digging through menus.
            </p>
            <ul className="space-y-3">
              {["Create batches by subject or grade", "Assign one or multiple teachers", "See students per batch instantly", "Link attendance and fees to each batch"].map((f) => (
                <li key={f} className="flex items-center gap-3 text-sm text-white/55">
                  <Check size={13} className="text-white/30 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
          <DashboardMockup />
        </div>
      </section>

      {/* ─── Feature Row 2: Attendance ─────────────────────────────────── */}
      <section className="py-20 px-6 border-t border-white/5 bg-white/[0.01]">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="order-2 lg:order-1">
            <AttendanceMockup />
          </div>
          <div className="order-1 lg:order-2">
            <Label>Attendance</Label>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-5">
              Mark attendance in seconds,<br />not minutes.
            </h2>
            <p className="text-white/45 font-light leading-relaxed mb-8">
              Open the batch, tap present or absent for each student. Lincly tracks the history,
              so you can see monthly attendance rates and catch students falling behind.
            </p>
            <ul className="space-y-3">
              {["Per-batch daily attendance", "Monthly attendance history per student", "Batch-level attendance rate", "See attendance alongside test performance"].map((f) => (
                <li key={f} className="flex items-center gap-3 text-sm text-white/55">
                  <Check size={13} className="text-white/30 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ─── Feature Row 3: Fees ───────────────────────────────────────── */}
      <section className="py-20 px-6 border-t border-white/5">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div>
            <Label>Fees</Label>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-5">
              Know exactly who owes what,<br />and when.
            </h2>
            <p className="text-white/45 font-light leading-relaxed mb-8">
              Add fees, record payments, and track outstanding dues per student.
              Lincly shows you total collected vs pending so you never lose track of institute revenue.
            </p>
            <ul className="space-y-3">
              {["Record payments per student", "Track pending and overdue dues", "View student fee ledger", "Monthly collection overview"].map((f) => (
                <li key={f} className="flex items-center gap-3 text-sm text-white/55">
                  <Check size={13} className="text-white/30 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
          <FeeMockup />
        </div>
      </section>

      {/* ─── How it works ──────────────────────────────────────────────── */}
      <section className="py-24 px-6 border-t border-white/5 bg-white/[0.01]">
        <div className="max-w-6xl mx-auto">
          <div className="mb-16 max-w-xl">
            <Label>Setup</Label>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Live in under 5 minutes.
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {/* Connector line */}
            <div className="hidden md:block absolute top-5 left-[17%] right-[17%] h-px bg-white/6" />
            {[
              { n: "01", title: "Create your institute", desc: "Sign up and fill in your institute name and details. Takes 60 seconds." },
              { n: "02", title: "Add batches & students", desc: "Create your first batch, add students. Teachers can be invited by email." },
              { n: "03", title: "Start managing", desc: "Mark attendance, enter test marks, record fees. Everything updates live." },
            ].map((s) => (
              <div key={s.n} className="relative z-10">
                <div className="w-10 h-10 rounded-full border border-white/10 bg-[#080808] flex items-center justify-center text-xs font-bold text-white/40 mb-5">
                  {s.n}
                </div>
                <h3 className="text-base font-semibold text-white mb-2">{s.title}</h3>
                <p className="text-sm text-white/40 font-light leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Pricing ───────────────────────────────────────────────────── */}
      <section id="pricing" className="py-24 px-6 border-t border-white/5">
        <div className="max-w-6xl mx-auto">
          <div className="mb-14">
            <Label>Pricing</Label>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Start free. Pay as you grow.
            </h2>
            <p className="text-white/40 font-light mt-3">
              No annual contracts. Switch plans anytime.
            </p>
          </div>

          <LandingPricing />

          <p className="text-xs text-white/25 mt-4">
            All plans billed monthly ·{" "}
            <Link to="/pricing" className="underline underline-offset-2 hover:text-white/45 transition-colors">
              Full plan details
            </Link>
          </p>
        </div>
      </section>

      {/* ─── FAQ ───────────────────────────────────────────────────────── */}
      <section id="faq" className="py-24 px-6 border-t border-white/5 bg-white/[0.01]">
        <div className="max-w-3xl mx-auto">
          <div className="mb-14">
            <Label>FAQ</Label>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Questions, answered.
            </h2>
          </div>
          <div className="divide-y divide-white/6">
            {FAQS.map((faq, i) => (
              <div key={i} className="py-5">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="flex items-center justify-between w-full text-left"
                >
                  <span className={`text-sm font-medium transition-colors ${openFaq === i ? "text-white" : "text-white/60"}`}>
                    {faq.q}
                  </span>
                  <ChevronDown
                    size={15}
                    className={`text-white/30 shrink-0 ml-4 transition-transform duration-200 ${openFaq === i ? "rotate-180" : ""}`}
                  />
                </button>
                {openFaq === i && (
                  <p className="mt-3 text-sm text-white/40 font-light leading-relaxed">
                    {faq.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Final CTA ─────────────────────────────────────────────────── */}
      <section className="py-28 px-6 border-t border-white/5 relative overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[500px] h-[250px] rounded-full bg-white/[0.04] blur-[100px]" />
        </div>
        <div className="max-w-2xl mx-auto text-center relative z-10">
          <h2 className="text-4xl sm:text-5xl font-bold tracking-tight text-white mb-5">
            Your institute deserves<br />better tools.
          </h2>
          <p className="text-white/40 font-light mb-10 text-lg">
            Join hundreds of institutes already running on Lincly.
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Link
              to="/register"
              className="h-12 px-8 rounded-xl bg-white text-black font-semibold text-sm flex items-center gap-2 hover:bg-white/90 transition-all"
            >
              Start for free
              <ArrowRight size={15} />
            </Link>
            <Link
              to="/pricing"
              className="h-12 px-8 rounded-xl border border-white/10 text-white/60 font-medium text-sm flex items-center gap-2 hover:bg-white/5 hover:text-white transition-all"
            >
              View pricing
              <ArrowUpRight size={14} />
            </Link>
          </div>
          <p className="text-xs text-white/20 mt-6">Free forever for small institutes</p>
        </div>
      </section>

      {/* ─── Footer ────────────────────────────────────────────────────── */}
      <footer className="border-t border-white/5 py-12 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start justify-between gap-8">
          <div className="space-y-3">
            <LinclyLogo size={24} />
            <p className="text-xs text-white/20">Manage your institute without the chaos.</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 md:gap-16">
            <div className="space-y-3">
              <p className="text-[10px] font-medium text-white/35 uppercase tracking-wider">Product</p>
              <ul className="space-y-2 text-xs text-white/40">
                <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
                <li><Link to="/pricing" className="hover:text-white transition-colors">Pricing</Link></li>
                <li><a href="#faq" className="hover:text-white transition-colors">FAQ</a></li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-[10px] font-medium text-white/35 uppercase tracking-wider">Legal & Compliance</p>
              <ul className="space-y-2 text-xs text-white/40">
                <li><Link to="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
                <li><Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                <li><Link to="/refund" className="hover:text-white transition-colors">Refund Policy</Link></li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-[10px] font-medium text-white/35 uppercase tracking-wider">Support</p>
              <ul className="space-y-2 text-xs text-white/40">
                <li><Link to="/contact" className="hover:text-white transition-colors">Contact Us</Link></li>
                <li><Link to="/login" className="hover:text-white transition-colors">Portal Login</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto border-t border-white/5 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/20">
          <p>© {new Date().getFullYear()} Lincly Technologies. All rights reserved.</p>
          <p className="font-light">Designed for educational excellence.</p>
        </div>
      </footer>
    </div>
  );
}
