import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Users, BookOpen, Clock, Calendar, CheckCircle, TrendingUp, AlertTriangle, Book, GraduationCap, Trophy } from "lucide-react";
import { useBatchOverviewQuery, useBatchAttendanceQuery, useBatchPerformanceQuery, useBatchAssignmentsQuery, useBatchTeachersQuery, useBatchLeaderboardQuery } from "@/hooks/useDashboard";
import { useState } from "react";
import CustomSelect from "@/components/ui/CustomSelect";
import { PageHeader, Skeleton, EmptyState } from "@lincly/ui-kit";

export default function BatchAnalysis() {
  const { batchId } = useParams();
  const navigate = useNavigate();
  const { data: overviewData, isLoading: loadingOverview, error: overviewError } = useBatchOverviewQuery(batchId);
  const { data: attendanceData, isLoading: loadingAttendance } = useBatchAttendanceQuery(batchId);
  const { data: performanceData, isLoading: loadingPerformance } = useBatchPerformanceQuery(batchId);
  const { data: assignmentsData, isLoading: loadingAssignments } = useBatchAssignmentsQuery(batchId);
  const { data: teachersData, isLoading: loadingTeachers } = useBatchTeachersQuery(batchId);
  const { data: leaderboardData, isLoading: loadingLeaderboard } = useBatchLeaderboardQuery(batchId);
  const [activeTab, setActiveTab] = useState("overview");

  const isLoading = loadingOverview || loadingAttendance || loadingPerformance || loadingAssignments || loadingTeachers || loadingLeaderboard;
  const error = overviewError;

  if (!batchId) return null;

  const tabs = [
    { id: "overview", label: "Overview", icon: BookOpen },
    { id: "attendance", label: "Attendance", icon: Calendar },
    { id: "performance", label: "Performance", icon: TrendingUp },
    { id: "assignments", label: "Assignments", icon: Book },
    { id: "teachers", label: "Teachers", icon: Users },
    { id: "leaderboard", label: "Leaderboard", icon: Trophy },
  ];

  return (
    <div className="max-w-7xl mx-auto animate-fade-in pb-24 lg:pb-10">
      <div className="mb-6 pb-4 border-b border-white/5">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-white/40 hover:text-white transition-colors mb-4 cursor-pointer"
        >
          <ArrowLeft size={16} />
          Back
        </button>

        <PageHeader
          title="Control Center"
          description="Deep Batch Analytics"
        />
      </div>

      {/* ── Tabs Navigation ── */}
      {/* Mobile view select dropdown */}
      <div className="block sm:hidden mb-6">
        <CustomSelect
          value={activeTab}
          options={tabs.map((tab) => ({ value: tab.id, label: tab.label }))}
          onChange={(val) => setActiveTab(val)}
        />
      </div>

      {/* Desktop view capsule tabs */}
      <div
        className="hidden sm:flex bg-black-2 border border-white/5 rounded-xl p-1 mb-8 gap-1 overflow-x-auto select-none"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none", WebkitOverflowScrolling: "touch" }}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap border rounded-lg transition-all duration-200 shrink-0 cursor-pointer ${
                isActive
                  ? "bg-accent-400/10 border-accent-400/25 text-accent-400 shadow-sm"
                  : "bg-transparent border-transparent text-white/40 hover:text-white hover:bg-white/5"
              }`}
            >
              <Icon size={16} className={isActive ? "text-accent-400" : "text-white/40"} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ── Main Content Area ── */}
      <div className="min-h-[50vh]">
        {isLoading ? (
          <div className="space-y-6 animate-pulse">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Skeleton.Card height={148} />
              <Skeleton.Card height={148} />
              <Skeleton.Card height={148} />
            </div>
            <div className="h-40 w-full bg-black-2 border border-white/5 rounded-xl" />
          </div>
        ) : error ? (
          <EmptyState
            icon={AlertTriangle}
            title="Failed to load analytics"
            description="We encountered an error loading this batch control panel data. Please try again."
          />
        ) : overviewData || attendanceData || performanceData || assignmentsData || teachersData ? (
          <div className="animate-fade-in">
            {/* ── OVERVIEW TAB ── */}
            {activeTab === "overview" && overviewData && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-black-2 p-6 rounded-xl border border-white/5 shadow-sm flex flex-col hover:border-white/10 hover:shadow-card-hover transition-all duration-300">
                    <div className="w-10 h-10 rounded-lg bg-accent-400/10 border border-accent-400/20 flex items-center justify-center text-accent-400 mb-4">
                      <Users size={20} />
                    </div>
                    <span className="text-3xl font-bold text-white tracking-tight">{overviewData.totalStudents}</span>
                    <span className="text-sm text-white/60 mt-1 font-semibold">Total Students</span>
                    <div className="mt-4 pt-4 border-t border-white/5 flex justify-between text-xs font-medium">
                      <span className="text-white/35">Active</span>
                      <span className="text-accent-400 font-bold">{overviewData.activeStudents}</span>
                    </div>
                  </div>
                  <div className="bg-black-2 p-6 rounded-xl border border-white/5 shadow-sm flex flex-col hover:border-white/10 hover:shadow-card-hover transition-all duration-300">
                    <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-4">
                      <BookOpen size={20} />
                    </div>
                    <span className="text-3xl font-bold text-white tracking-tight">{overviewData.subjects.length}</span>
                    <span className="text-sm text-white/60 mt-1 font-semibold">Subjects Assigned</span>
                    <div className="mt-4 pt-4 border-t border-white/5 flex justify-between text-xs font-medium">
                      <span className="text-white/35">Standard</span>
                      <span className="text-white font-bold">{overviewData.standard}</span>
                    </div>
                  </div>
                  <div className="bg-black-2 p-6 rounded-xl border border-white/5 shadow-sm flex flex-col hover:border-white/10 hover:shadow-card-hover transition-all duration-300">
                    <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-4">
                      <Users size={20} />
                    </div>
                    <span className="text-3xl font-bold text-white tracking-tight">{overviewData.teachers.length}</span>
                    <span className="text-sm text-white/60 mt-1 font-semibold">Teachers Assigned</span>
                  </div>
                </div>
              </div>
            )}

            {/* ── ATTENDANCE TAB ── */}
            {activeTab === "attendance" && attendanceData && (
              <div className="space-y-5">

                {/* Trend Chart — full width */}
                <div className="bg-black-2 border border-white/5 rounded-xl p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                    <div>
                      <h4 className="text-sm font-semibold text-white">Attendance Trend</h4>
                      <p className="text-[10px] text-white/30 font-medium mt-0.5">Last {attendanceData.trendGraph.length} sessions</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1.5 text-[10px] font-semibold text-white/40">
                        <span className="w-2 h-2 rounded-full bg-accent-400 inline-block" />≥75%
                      </span>
                      <span className="flex items-center gap-1.5 text-[10px] font-semibold text-white/40">
                        <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />≥50%
                      </span>
                      <span className="flex items-center gap-1.5 text-[10px] font-semibold text-white/40">
                        <span className="w-2 h-2 rounded-full bg-rose-400 inline-block" />&lt;50%
                      </span>
                    </div>
                  </div>

                  {/* Chart */}
                  <div className="relative" style={{ height: '180px' }}>
                    {/* Gridlines */}
                    {[75, 50, 25].map((mark) => (
                      <div
                        key={mark}
                        className="absolute left-0 right-0 flex items-center gap-2"
                        style={{ bottom: `calc(${mark}% + 20px)` }}
                      >
                        <span className="text-[9px] font-medium text-white/20 w-5 text-right shrink-0">{mark}</span>
                        <div className="flex-1 border-t border-dashed border-white/[0.06]" />
                      </div>
                    ))}

                    {/* Bars area */}
                    <div className="absolute inset-0 flex items-end gap-1 sm:gap-2 pl-7" style={{ paddingBottom: '20px' }}>
                      {attendanceData.trendGraph.map((day, i) => {
                        const pct = Number(day.percentage);
                        const isGood = pct >= 75;
                        const isOk = pct >= 50;
                        const barClass = isGood ? "bg-accent-400" : isOk ? "bg-amber-400" : "bg-rose-400";
                        const textClass = isGood ? "text-accent-400" : isOk ? "text-amber-400" : "text-rose-400";

                        return (
                          <div key={i} className="flex-1 flex flex-col items-center justify-end h-full group select-none min-w-0">
                            <span className={`text-[9px] font-bold ${textClass} mb-1 opacity-0 group-hover:opacity-100 transition-opacity tabular-nums`}>
                              {pct}%
                            </span>
                            <div
                              className={`w-full rounded-t-[4px] ${barClass} opacity-75 group-hover:opacity-100 transition-all duration-300`}
                              style={{ height: `${Math.max(pct, 2)}%` }}
                            />
                            <span className="text-[9px] font-medium text-white/25 text-center w-full truncate mt-1.5">
                              {day.date.substring(5)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Stats row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Overall % */}
                  <div className="bg-black-2 border border-white/5 rounded-xl p-5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-white/35 mb-2">Overall Batch Attendance</p>
                    <div className="flex items-end gap-2">
                      <span className="text-4xl font-bold text-white tracking-tight">{attendanceData.overallPct}%</span>
                      <span className="text-xs font-bold text-accent-400 mb-1">LIFETIME</span>
                    </div>
                    {/* Progress bar */}
                    <div className="mt-4 h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          attendanceData.overallPct >= 75 ? "bg-accent-400" :
                          attendanceData.overallPct >= 50 ? "bg-amber-400" : "bg-rose-400"
                        }`}
                        style={{ width: `${attendanceData.overallPct}%`, transition: 'width 0.6s ease' }}
                      />
                    </div>
                  </div>

                  {/* Red flags */}
                  <div className={`border rounded-xl p-5 ${
                    attendanceData.lowAttendanceStudents.length > 0
                      ? "bg-rose-500/5 border-rose-500/15"
                      : "bg-accent-400/5 border-accent-400/15"
                  }`}>
                    <p className={`text-[10px] font-bold uppercase tracking-wider mb-2 ${
                      attendanceData.lowAttendanceStudents.length > 0 ? "text-rose-400/70" : "text-accent-400/70"
                    }`}>
                      {attendanceData.lowAttendanceStudents.length > 0 ? "Red Flag Students" : "Batch Health"}
                    </p>
                    {attendanceData.lowAttendanceStudents.length === 0 ? (
                      <div className="flex items-center gap-2">
                        <CheckCircle size={18} className="text-accent-400" />
                        <span className="text-sm font-semibold text-white/70">All above 75%</span>
                      </div>
                    ) : (
                      <>
                        <p className="text-3xl font-bold text-rose-400 tracking-tight">
                          {attendanceData.lowAttendanceStudents.length}
                          <span className="text-sm font-semibold text-rose-400/60 ml-1">students</span>
                        </p>
                        <p className="text-[10px] text-white/25 font-medium mt-0.5">Below 75% attendance</p>
                      </>
                    )}
                  </div>
                </div>

                {/* Red flag student list */}
                {attendanceData.lowAttendanceStudents.length > 0 && (
                  <div className="bg-black-2 border border-rose-500/10 rounded-xl overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-rose-500/10 bg-rose-500/5 flex items-center gap-2">
                      <AlertTriangle size={13} className="text-rose-400" />
                      <h4 className="text-xs font-bold text-rose-400 uppercase tracking-wider">Below 75% — Needs Attention</h4>
                    </div>
                    <div className="divide-y divide-white/[0.03]">
                      {attendanceData.lowAttendanceStudents.map((s, i) => {
                        const pct = Number(s.percentage);
                        return (
                          <div key={i} className="flex items-center justify-between px-5 py-3 hover:bg-white/[0.02] transition-colors">
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="text-xs font-bold text-white/25 w-4 shrink-0">#{i + 1}</span>
                              <span className="text-sm font-semibold text-white/80 truncate">{s.name}</span>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <div className="hidden sm:block w-16 h-1.5 bg-white/5 rounded-full overflow-hidden">
                                <div className="h-full bg-rose-400 rounded-full" style={{ width: `${pct}%` }} />
                              </div>
                              <span className="text-sm font-bold text-rose-400 tabular-nums">{pct}%</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── PERFORMANCE TAB ── */}
            {activeTab === "performance" && performanceData && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  <div className="bg-black-2 p-5 rounded-xl border border-white/5 shadow-sm">
                    <p className="text-[10px] text-white/35 font-semibold uppercase tracking-wider mb-1">Batch Average</p>
                    <p className="text-2xl font-bold text-white tracking-tight">{performanceData.avgBatchScore}%</p>
                  </div>
                  <div className="bg-black-2 p-5 rounded-xl border border-white/5 shadow-sm">
                    <p className="text-[10px] text-white/35 font-semibold uppercase tracking-wider mb-1">Highest Score</p>
                    <p className="text-2xl font-bold text-accent-400 tracking-tight">{performanceData.highestScore}%</p>
                  </div>
                  <div className="bg-black-2 p-5 rounded-xl border border-white/5 shadow-sm">
                    <p className="text-[10px] text-white/35 font-semibold uppercase tracking-wider mb-1">Lowest Score</p>
                    <p className="text-2xl font-bold text-rose-400 tracking-tight">{performanceData.lowestScore}%</p>
                  </div>
                  <div className="bg-black-2 p-5 rounded-xl border border-white/5 shadow-sm">
                    <p className="text-[10px] text-white/35 font-semibold uppercase tracking-wider mb-1">Pass Percentage</p>
                    <p className="text-2xl font-bold text-blue-400 tracking-tight">{performanceData.passFailPct}%</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-black-2 p-6 rounded-xl border border-white/5 shadow-sm">
                    <h4 className="text-sm font-semibold text-white mb-6">Recent Test Averages</h4>
                    <div className="space-y-5">
                      {performanceData.testAverages.length === 0 ? (
                        <p className="text-sm text-white/35">No recent tests found.</p>
                      ) : (
                        performanceData.testAverages.map((t, i) => (
                          <div key={i}>
                            <div className="flex justify-between text-sm mb-1.5 font-medium">
                              <span className="text-white/80 font-bold truncate pr-4">{t.title}</span>
                              <span className="text-accent-400 font-bold">{t.average}%</span>
                            </div>
                            <div className="w-full bg-white/5 rounded-full h-2">
                              <div className="bg-accent-400 h-2 rounded-full" style={{ width: `${t.average}%` }}></div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                  
                  <div className="bg-black-2 p-6 rounded-xl border border-white/5 shadow-sm">
                    <h4 className="text-sm font-semibold text-white mb-6 flex items-center gap-2">
                      <GraduationCap className="text-amber-400" size={20} /> Top Performers
                    </h4>
                    <div className="space-y-4">
                      {performanceData.topStudents.length === 0 ? (
                        <p className="text-sm text-white/35">Not enough data to rank students.</p>
                      ) : (
                        performanceData.topStudents.map((s, i) => (
                          <div key={i} className="flex items-center justify-between p-3.5 bg-white/[0.01] border border-white/5 rounded-xl">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-white/5 border border-white/5 flex items-center justify-center font-bold text-sm text-white/40">
                                #{i + 1}
                              </div>
                              <span className="text-sm font-semibold text-white">{s.name}</span>
                            </div>
                            <span className="text-sm font-bold text-accent-400">{s.compositeScore}%</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── ASSIGNMENTS & TEACHERS TAB ── */}
            {activeTab === "assignments" && assignmentsData && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-black-2 p-6 rounded-xl border border-white/5 shadow-sm flex flex-col items-center text-center hover:border-white/10 hover:shadow-card-hover transition-all duration-300">
                  <div className="w-12 h-12 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-4">
                    <Book size={24} />
                  </div>
                  <span className="text-3xl font-bold text-white tracking-tight">{assignmentsData.totalAssigned}</span>
                  <span className="text-sm text-white/60 mt-1 font-semibold">Total Assignments</span>
                </div>
                <div className="bg-black-2 p-6 rounded-xl border border-white/5 shadow-sm flex flex-col items-center text-center hover:border-white/10 hover:shadow-card-hover transition-all duration-300">
                  <div className="w-12 h-12 rounded-lg bg-accent-400/10 border border-accent-400/20 flex items-center justify-center text-accent-400 mb-4">
                    <CheckCircle size={24} />
                  </div>
                  <span className="text-3xl font-bold text-white tracking-tight">{assignmentsData.submissionRate}%</span>
                  <span className="text-sm text-white/60 mt-1 font-semibold">Avg Submission Rate</span>
                </div>
                <div className="bg-black-2 p-6 rounded-xl border border-white/5 shadow-sm flex flex-col items-center text-center hover:border-white/10 hover:shadow-card-hover transition-all duration-300">
                  <div className="w-12 h-12 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-4">
                    <Clock size={24} />
                  </div>
                  <span className="text-3xl font-bold text-white tracking-tight">{assignmentsData.pendingReview}</span>
                  <span className="text-sm text-white/60 mt-1 font-semibold">Pending Completions</span>
                </div>
              </div>
            )}

            {activeTab === "teachers" && teachersData && (
              <div className="grid grid-cols-1 gap-4">
                {teachersData.map((t, i) => (
                  <div key={i} className="bg-black-2 p-5 rounded-xl border border-white/5 shadow-sm flex items-center justify-between hover:border-white/10 hover:shadow-card-hover transition-all duration-300">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-white/5 border border-white/5 text-white flex items-center justify-center font-bold text-lg">
                        {t.name.charAt(0)}
                      </div>
                      <div>
                        <h4 className="text-white font-semibold text-sm sm:text-base">{t.name}</h4>
                        <p className="text-xs text-white/35 mt-0.5 font-medium">Assigned Educator</p>
                      </div>
                    </div>
                    <div className="flex gap-6">
                      <div className="text-center">
                        <p className="text-lg font-bold text-white tracking-tight">{t.attendanceTaken}</p>
                        <p className="text-xs text-white/35 mt-0.5 font-semibold">Attendance Logs</p>
                      </div>
                      <div className="text-center">
                        <p className="text-lg font-bold text-white tracking-tight">{t.testsCreated}</p>
                        <p className="text-xs text-white/35 mt-0.5 font-semibold">Tests</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* ── LEADERBOARD TAB ── */}
            {activeTab === "leaderboard" && (
              <div className="space-y-4">
                {/* Header card */}
                <div className="bg-black-2 border border-white/5 rounded-xl p-5 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-400/10 border border-accent-400/20">
                    <Trophy className="h-5 w-5 text-accent-400" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-white tracking-tight">Batch Leaderboard</h3>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-white/35 mt-0.5">Composite Rank — Attendance + Tests + Assignments</p>
                  </div>
                </div>

                {loadingLeaderboard ? (
                  <div className="space-y-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton.Card key={i} height={60} />
                    ))}
                  </div>
                ) : !leaderboardData || leaderboardData.length === 0 ? (
                  <div className="bg-black-2 border border-white/5 rounded-xl p-10 flex flex-col items-center gap-3">
                    <Trophy className="h-10 w-10 text-white/15" />
                    <p className="text-white/35 text-sm font-medium">No leaderboard data yet</p>
                    <p className="text-white/20 text-xs text-center max-w-xs">
                      Leaderboard is calculated automatically once attendance, tests, or assignments are recorded.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {leaderboardData.map((student) => {
                      const isTop = student.rank <= 3;
                      const rankColors = {
                        1: { bg: "bg-accent-400/10 border-accent-400/25", text: "text-accent-400", badge: "bg-accent-400/15 border-accent-400/30" },
                        2: { bg: "bg-white/[0.04] border-white/10", text: "text-white/70", badge: "bg-white/10 border-white/15" },
                        3: { bg: "bg-white/[0.02] border-white/8", text: "text-white/60", badge: "bg-white/8 border-white/10" },
                      };
                      const theme = rankColors[student.rank] || { bg: "bg-white/[0.01] border-white/5", text: "text-white/35", badge: "bg-white/5 border-white/8" };
                      const pct = parseFloat(student.percentage);
                      const scoreColor = pct >= 80 ? "text-accent-400" : pct >= 50 ? "text-amber-400" : "text-rose-400";

                      return (
                        <div
                          key={student.studentId}
                          className={`flex items-center justify-between p-3 rounded-xl border ${theme.bg} transition-all hover:opacity-90`}
                        >
                          {/* Rank + Name */}
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`flex items-center justify-center w-8 h-8 rounded-full shrink-0 border ${theme.badge}`}>
                              {student.rank === 1 ? (
                                <Trophy size={14} className={theme.text} />
                              ) : (
                                <span className={`text-xs font-bold ${theme.text}`}>#{student.rank}</span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className={`font-semibold text-sm truncate ${isTop ? "text-white" : "text-white/75"}`}>
                                {student.name}
                              </p>
                              {/* Sub-scores */}
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[9px] font-medium text-white/30 uppercase tracking-wider">
                                  Att {student.attendanceScore}%
                                </span>
                                <span className="text-white/15">·</span>
                                <span className="text-[9px] font-medium text-white/30 uppercase tracking-wider">
                                  Test {student.testScore}%
                                </span>
                                <span className="text-white/15">·</span>
                                <span className="text-[9px] font-medium text-white/30 uppercase tracking-wider">
                                  Asn {student.assignmentScore}%
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Composite Score */}
                          <div className="flex flex-col items-end shrink-0 ml-4">
                            <span className={`font-bold text-base tabular-nums leading-none ${scoreColor}`}>
                              {pct.toFixed(1)}%
                            </span>
                            <span className="text-[9px] font-semibold text-white/25 uppercase tracking-wider mt-0.5">Score</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
