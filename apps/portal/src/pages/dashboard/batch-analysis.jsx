import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2, Users, BookOpen, Clock, Calendar, CheckCircle, TrendingUp, AlertTriangle, Book, Wallet, GraduationCap } from "lucide-react";
import { useBatchOverviewQuery, useBatchAttendanceQuery, useBatchPerformanceQuery, useBatchAssignmentsQuery, useBatchTeachersQuery } from "@/hooks/useDashboard";
import { useState } from "react";

export default function BatchAnalysis() {
  const { batchId } = useParams();
  const navigate = useNavigate();
  const { data: overviewData, isLoading: loadingOverview, error: overviewError } = useBatchOverviewQuery(batchId);
  const { data: attendanceData, isLoading: loadingAttendance } = useBatchAttendanceQuery(batchId);
  const { data: performanceData, isLoading: loadingPerformance } = useBatchPerformanceQuery(batchId);
  const { data: assignmentsData, isLoading: loadingAssignments } = useBatchAssignmentsQuery(batchId);
  const { data: teachersData, isLoading: loadingTeachers } = useBatchTeachersQuery(batchId);
  const [activeTab, setActiveTab] = useState("overview");

  const isLoading = loadingOverview || loadingAttendance || loadingPerformance || loadingAssignments || loadingTeachers;
  const error = overviewError;

  if (!batchId) return null;

  const tabs = [
    { id: "overview", label: "Overview", icon: BookOpen },
    { id: "attendance", label: "Attendance", icon: Calendar },
    { id: "performance", label: "Performance", icon: TrendingUp },
    { id: "assignments", label: "Assignments", icon: Book },
    { id: "teachers", label: "Teachers", icon: Users },
  ];

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount / 100);
  };

  return (
    <div className="max-w-7xl mx-auto animate-fade-in pb-24 lg:pb-10">
      <div className="mb-6 pb-4 border-b border-white/5">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-white/40 hover:text-white transition-colors mb-4"
        >
          <ArrowLeft size={16} />
          Back
        </button>

        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Control Center</h1>
          <p className="text-sm text-white/35 mt-1">Deep Batch Analytics</p>
        </div>
      </div>

      {/* ── Center Capsule Tabs Navigation ── */}
      <div
        className="bg-white/[0.02] border border-white/5 rounded-xl p-1 mb-8 flex gap-1 overflow-x-auto select-none"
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
                  ? "bg-white/5 border-white/10 text-white shadow-soft"
                  : "bg-transparent border-transparent text-white/40 hover:text-white/70 hover:bg-white/[0.01]"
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
          <div className="flex flex-col items-center justify-center py-32 w-full gap-3 text-white/30">
            <Loader2 className="h-10 w-10 animate-spin text-white/60" />
            <span className="text-sm font-medium text-white/40">Aggregating batch data...</span>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-full py-32 gap-4 text-center">
            <div className="p-4 bg-rose-500/10 rounded-full">
              <AlertTriangle className="h-8 w-8 text-rose-400" />
            </div>
            <div>
              <p className="text-rose-400 font-semibold text-lg">Failed to load analytics</p>
              <p className="text-white/35 mt-1">Please try again later.</p>
            </div>
          </div>
        ) : overviewData || attendanceData || performanceData || assignmentsData || teachersData ? (
          <div className="animate-fade-in-up">
            {/* ── OVERVIEW TAB ── */}
            {activeTab === "overview" && overviewData && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white/[0.02] p-6 rounded-2xl border border-white/8 shadow-lg flex flex-col hover:bg-white/[0.03] transition-all">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-4">
                      <Users size={20} />
                    </div>
                    <span className="text-3xl font-bold text-white tracking-tight">{overviewData.totalStudents}</span>
                    <span className="text-sm text-white/60 mt-1 font-semibold">Total Students</span>
                    <div className="mt-4 pt-4 border-t border-white/5 flex justify-between text-xs font-medium">
                      <span className="text-white/35">Active</span>
                      <span className="text-emerald-400 font-bold">{overviewData.activeStudents}</span>
                    </div>
                  </div>
                  <div className="bg-white/[0.02] p-6 rounded-2xl border border-white/8 shadow-lg flex flex-col hover:bg-white/[0.03] transition-all">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-4">
                      <BookOpen size={20} />
                    </div>
                    <span className="text-3xl font-bold text-white tracking-tight">{overviewData.subjects.length}</span>
                    <span className="text-sm text-white/60 mt-1 font-semibold">Subjects Assigned</span>
                    <div className="mt-4 pt-4 border-t border-white/5 flex justify-between text-xs font-medium">
                      <span className="text-white/35">Standard</span>
                      <span className="text-white font-bold">{overviewData.standard}</span>
                    </div>
                  </div>
                  <div className="bg-white/[0.02] p-6 rounded-2xl border border-white/8 shadow-lg flex flex-col hover:bg-white/[0.03] transition-all">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-4">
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
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white/[0.02] p-6 rounded-2xl border border-white/8 shadow-lg">
                  <h4 className="text-lg font-semibold text-white mb-4">Attendance Trend (Last 7 Sessions)</h4>
                  <div className="flex items-end justify-between gap-2 h-40 mt-8">
                    {attendanceData.trendGraph.map((day, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center justify-end h-full gap-2 group select-none">
                        <span className="text-xs font-semibold text-white/70 opacity-0 group-hover:opacity-100 transition-opacity">
                          {day.percentage}%
                        </span>
                        <div className="w-full bg-white/5 relative rounded-t-lg h-28 flex-shrink-0 group-hover:bg-white/10 transition-colors">
                          <div 
                            className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-emerald-600 to-teal-400 rounded-t-lg transition-all duration-500 group-hover:opacity-90"
                            style={{ height: `${day.percentage}%` }}
                          ></div>
                        </div>
                        <span className="text-[10px] sm:text-xs text-white/35 text-center w-full truncate">
                          {day.date.substring(5)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-6">
                  <div className="bg-white/[0.02] p-6 rounded-2xl border border-white/8 shadow-lg">
                    <h4 className="text-sm font-semibold text-white/50 mb-1">Overall Batch Attendance</h4>
                    <div className="flex items-end gap-2">
                      <span className="text-4xl font-bold text-white tracking-tight">{attendanceData.overallPct}%</span>
                      <span className="text-sm text-emerald-400 mb-1 font-bold">Lifetime</span>
                    </div>
                  </div>
                  <div className="bg-white/[0.02] p-6 rounded-2xl border border-rose-500/20 bg-rose-500/5 shadow-lg">
                    <h4 className="text-sm font-semibold text-rose-400 mb-4 flex items-center gap-2">
                      <AlertTriangle size={16} /> Red Flag Students (&lt;75%)
                    </h4>
                    <div className="space-y-3 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                      {attendanceData.lowAttendanceStudents.length === 0 ? (
                        <p className="text-sm text-white/35">No students are currently below 75%.</p>
                      ) : (
                        attendanceData.lowAttendanceStudents.map((s, i) => (
                          <div key={i} className="flex items-center justify-between border-b border-white/5 pb-2 last:border-0 last:pb-0">
                            <span className="text-sm text-white/85 font-semibold">{s.name}</span>
                            <span className="text-sm font-bold text-rose-400">{s.percentage}%</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── PERFORMANCE TAB ── */}
            {activeTab === "performance" && performanceData && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  <div className="bg-white/[0.02] p-5 rounded-2xl border border-white/8 shadow-lg">
                    <p className="text-xs text-white/35 font-semibold uppercase tracking-wider mb-1">Batch Average</p>
                    <p className="text-2xl font-bold text-white tracking-tight">{performanceData.avgBatchScore}%</p>
                  </div>
                  <div className="bg-white/[0.02] p-5 rounded-2xl border border-white/8 shadow-lg">
                    <p className="text-xs text-white/35 font-semibold uppercase tracking-wider mb-1">Highest Score</p>
                    <p className="text-2xl font-bold text-emerald-400 tracking-tight">{performanceData.highestScore}%</p>
                  </div>
                  <div className="bg-white/[0.02] p-5 rounded-2xl border border-white/8 shadow-lg">
                    <p className="text-xs text-white/35 font-semibold uppercase tracking-wider mb-1">Lowest Score</p>
                    <p className="text-2xl font-bold text-rose-400 tracking-tight">{performanceData.lowestScore}%</p>
                  </div>
                  <div className="bg-white/[0.02] p-5 rounded-2xl border border-white/8 shadow-lg">
                    <p className="text-xs text-white/35 font-semibold uppercase tracking-wider mb-1">Pass Percentage</p>
                    <p className="text-2xl font-bold text-blue-400 tracking-tight">{performanceData.passFailPct}%</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white/[0.02] p-6 rounded-2xl border border-white/8 shadow-lg">
                    <h4 className="text-lg font-semibold text-white mb-6">Recent Test Averages</h4>
                    <div className="space-y-5">
                      {performanceData.testAverages.length === 0 ? (
                        <p className="text-sm text-white/35">No recent tests found.</p>
                      ) : (
                        performanceData.testAverages.map((t, i) => (
                          <div key={i}>
                            <div className="flex justify-between text-sm mb-1.5 font-medium">
                              <span className="text-white/80 font-bold truncate pr-4">{t.title}</span>
                              <span className="text-emerald-400 font-bold">{t.average}%</span>
                            </div>
                            <div className="w-full bg-white/5 rounded-full h-2">
                              <div className="bg-gradient-to-r from-emerald-500 to-teal-400 h-2 rounded-full" style={{ width: `${t.average}%` }}></div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                  
                  <div className="bg-white/[0.02] p-6 rounded-2xl border border-white/8 shadow-lg">
                    <h4 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                      <GraduationCap className="text-amber-400" size={20} /> Top Performers
                    </h4>
                    <div className="space-y-4">
                      {performanceData.topStudents.length === 0 ? (
                        <p className="text-sm text-white/35">Not enough data to rank students.</p>
                      ) : (
                        performanceData.topStudents.map((s, i) => (
                          <div key={i} className="flex items-center justify-between p-3.5 bg-white/5 border border-white/5 rounded-xl">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-white/5 border border-white/8 flex items-center justify-center font-bold text-sm text-white/60">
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
                <div className="bg-white/[0.02] p-6 rounded-2xl border border-white/8 shadow-lg flex flex-col items-center text-center hover:bg-white/[0.03] transition-all">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-4">
                    <Book size={24} />
                  </div>
                  <span className="text-3xl font-bold text-white tracking-tight">{assignmentsData.totalAssigned}</span>
                  <span className="text-sm text-white/60 mt-1 font-semibold">Total Assignments</span>
                </div>
                <div className="bg-white/[0.02] p-6 rounded-2xl border border-white/8 shadow-lg flex flex-col items-center text-center hover:bg-white/[0.03] transition-all">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-4">
                    <CheckCircle size={24} />
                  </div>
                  <span className="text-3xl font-bold text-white tracking-tight">{assignmentsData.submissionRate}%</span>
                  <span className="text-sm text-white/60 mt-1 font-semibold">Avg Submission Rate</span>
                </div>
                <div className="bg-white/[0.02] p-6 rounded-2xl border border-white/8 shadow-lg flex flex-col items-center text-center hover:bg-white/[0.03] transition-all">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-4">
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
                  <div key={i} className="bg-white/[0.02] p-5 rounded-2xl border border-white/8 shadow-lg flex items-center justify-between hover:bg-white/[0.03] transition-all">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-white/5 border border-white/8 text-white flex items-center justify-center font-bold text-lg">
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
          </div>
        ) : null}
      </div>
    </div>
  );
}
