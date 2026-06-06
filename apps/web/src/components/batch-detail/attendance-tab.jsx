import { useState, useEffect, useMemo, useRef } from "react";
import { ClipboardCheck, Search, X } from "lucide-react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useAttendanceQuery, useSaveAttendanceMutation } from "@/hooks/useAttendance";
import { toast } from "@/stores/toast-store";

function isSameAttendanceMap(prev, next) {
  const prevKeys = Object.keys(prev);
  const nextKeys = Object.keys(next);
  if (prevKeys.length !== nextKeys.length) return false;

  for (const key of nextKeys) {
    if (prev[key] !== next[key]) return false;
  }

  return true;
}

export function AttendanceTab({ batch }) {
  const [date, setDate] = useState(() => {
    const today = new Date();
    // Use local date format YYYY-MM-DD
    return new Date(today.getTime() - (today.getTimezoneOffset() * 60000)).toISOString().split("T")[0];
  });

  const { data: attendanceData = [], isLoading } = useAttendanceQuery(batch.id, date);
  const saveMutation = useSaveAttendanceMutation();

  // Search & filter state
  const [search, setSearch] = useState("");
  const [showUnmarkedOnly, setShowUnmarkedOnly] = useState(false);

  // Local state for attendance to allow editing before save
  const [localAttendance, setLocalAttendance] = useState({});
  const normalizedAttendance = useMemo(() => {
    if (Array.isArray(attendanceData)) return attendanceData;
    if (Array.isArray(attendanceData?.records)) return attendanceData.records;
    if (Array.isArray(attendanceData?.data)) return attendanceData.data;
    return [];
  }, [attendanceData]);

  // Sync local state when query data changes or date changes
  useEffect(() => {
    const newLocal = {};
    // Initialize with unselected status, then override with saved data
    batch.students?.forEach((s) => {
      const record = normalizedAttendance.find((a) => a.studentId === s.id);
      newLocal[s.id] = record ? record.status : null;
    });
    setLocalAttendance((prev) => (isSameAttendanceMap(prev, newLocal) ? prev : newLocal));
  }, [normalizedAttendance, batch.students]);

  const handleStatusChange = (studentId, status) => {
    setLocalAttendance((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleSave = () => {
    const records = Object.entries(localAttendance)
      .filter(([_, status]) => status !== null) // Only save if selected
      .map(([studentId, status]) => ({ studentId, status }));

    if (records.length === 0) {
      toast.info("No attendance marked to save.");
      return;
    }

    saveMutation.mutate(
      { batchId: batch.id, date, records },
      {
        onSuccess: () => {
          toast.success("Attendance saved successfully!");
        },
        onError: () => {
          toast.error("Failed to save attendance.");
        },
      }
    );
  };

  const markAll = (status) => {
    const newLocal = { ...localAttendance };
    batch.students?.forEach((s) => {
      newLocal[s.id] = status;
    });
    setLocalAttendance(newLocal);
  };

  // ── Derived stats (full list, not filtered — always accurate) ──
  const stats = useMemo(() => {
    const total = batch.students?.length || 0;
    const present = Object.values(localAttendance).filter((v) => v === "present").length;
    const absent = Object.values(localAttendance).filter((v) => v === "absent").length;
    const unmarked = total - present - absent;
    return { total, present, absent, unmarked };
  }, [localAttendance, batch.students]);

  // ── Filtered student list (client-side, does NOT affect Save) ──
  const filteredStudents = useMemo(() => {
    let list = batch.students || [];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((s) => s.name?.toLowerCase().includes(q));
    }
    if (showUnmarkedOnly) {
      list = list.filter((s) => localAttendance[s.id] === null || localAttendance[s.id] === undefined);
    }
    return list;
  }, [batch.students, search, showUnmarkedOnly, localAttendance]);

  // Virtualizer for optimization
  const parentRef = useRef(null);
  const rowVirtualizer = useVirtualizer({
    count: filteredStudents.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 68, // taller rows for touch targets
    overscan: 10,
  });

  return (
    <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden shadow-lg backdrop-blur min-w-0 max-w-full">
      {/* ── Top Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between px-5 py-4 border-b border-white/5 gap-4 sm:gap-0 bg-white/[0.01]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <ClipboardCheck size={18} className="text-accent-400" />
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">Daily Attendance</h2>
            <span className="hidden sm:inline-flex px-2.5 py-0.5 bg-white/5 border border-white/5 text-white/50 text-xs rounded-full font-semibold">
              {batch.students?.length || 0}
            </span>
          </div>
          {/* Mobile Save Button */}
          <button
            onClick={handleSave}
            disabled={saveMutation.isPending || isLoading}
            className="sm:hidden px-4 py-1.5 bg-accent-500 hover:bg-accent-600 disabled:bg-white/5 disabled:text-white/20 border border-transparent disabled:border-white/5 text-white text-xs font-semibold rounded-lg shadow-soft transition-all duration-200 cursor-pointer disabled:cursor-not-allowed"
          >
            {saveMutation.isPending ? "Saving..." : "Save"}
          </button>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="date"
            value={date}
            max={new Intl.DateTimeFormat("en-CA").format(new Date())}
            onChange={(e) => setDate(e.target.value)}
            className="w-full sm:w-auto px-3.5 py-1.5 bg-white/5 border border-white/10 rounded-lg text-sm text-white outline-none focus:border-accent-400 focus:ring-1 focus:ring-accent-400/20"
          />
          {/* Desktop Save Button */}
          <button
            onClick={handleSave}
            disabled={saveMutation.isPending || isLoading}
            className="hidden sm:block px-4.5 py-1.5 bg-accent-500 hover:bg-accent-600 disabled:bg-white/5 disabled:text-white/20 border border-transparent disabled:border-white/5 text-white text-sm font-semibold rounded-lg shadow-soft transition-all duration-200 cursor-pointer disabled:cursor-not-allowed"
          >
            {saveMutation.isPending ? "Saving..." : "Save"}
          </button>
        </div>
      </div>

      {/* ── Summary Stats ── */}
      {(batch.students?.length || 0) > 0 && !isLoading && (
        <div className="px-5 py-3 border-b border-white/5 bg-black/10 flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-2 bg-white/[0.02] border border-white/5 px-2.5 py-1 rounded-lg">
            <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block shadow-[0_0_8px_rgba(52,211,153,0.5)]" />
            <span className="text-xs text-white/60 font-medium">
              <span className="hidden sm:inline">Present: </span><strong className="text-emerald-400 font-semibold">{stats.present}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2 bg-white/[0.02] border border-white/5 px-2.5 py-1 rounded-lg">
            <span className="w-2 h-2 rounded-full bg-rose-400 inline-block shadow-[0_0_8px_rgba(251,113,133,0.5)]" />
            <span className="text-xs text-white/60 font-medium">
              <span className="hidden sm:inline">Absent: </span><strong className="text-rose-400 font-semibold">{stats.absent}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2 bg-white/[0.02] border border-white/5 px-2.5 py-1 rounded-lg">
            <span className="w-2 h-2 rounded-full bg-white/20 inline-block" />
            <span className="text-xs text-white/40 font-medium">
              <span className="hidden sm:inline">Unmarked: </span><strong className="text-white/50 font-semibold">{stats.unmarked}</strong>
            </span>
          </div>
          <div className="flex-1 min-w-[120px] hidden sm:block">
            <div className="h-2 rounded-full bg-white/5 overflow-hidden flex border border-white/5 shadow-inner">
              <div className="bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300" style={{ width: `${stats.total ? (stats.present / stats.total) * 100 : 0}%` }} />
              <div className="bg-gradient-to-r from-rose-500 to-red-400 transition-all duration-300" style={{ width: `${stats.total ? (stats.absent / stats.total) * 100 : 0}%` }} />
            </div>
          </div>
        </div>
      )}

      {/* ── Toolbar ── */}
      <div className="px-5 py-3 border-b border-white/5 bg-black/20 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
        {/* Search & Filter - Stacks on top in mobile for easier reach */}
        <div className="flex items-center gap-2 w-full sm:w-auto sm:ml-auto order-1 sm:order-2">
          <div className="relative flex-1 sm:flex-none">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full sm:w-52 pl-9 pr-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs text-white placeholder-white/20 outline-none focus:border-accent-400 focus:ring-1 focus:ring-accent-400/20 transition-all"
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors cursor-pointer">
                <X size={12} />
              </button>
            )}
          </div>
          <button
            onClick={() => setShowUnmarkedOnly((v) => !v)}
            className={`px-3 py-1.5 text-[11px] font-semibold rounded-lg border transition-all cursor-pointer shadow-soft whitespace-nowrap shrink-0 ${showUnmarkedOnly
                ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                : "bg-white/5 text-white/40 border-white/5 hover:bg-white/10 hover:text-white/60"
              }`}
          >
            {showUnmarkedOnly ? "All" : "Unmarked"}
          </button>
        </div>

        {/* Quick Actions */}
        <div className="flex items-center gap-2 shrink-0 order-2 sm:order-1 border-t border-white/5 sm:border-t-0 pt-3 sm:pt-0">
          <span className="hidden sm:inline text-xs font-semibold text-white/45">Quick:</span>
          <button onClick={() => markAll("present")} className="flex-1 sm:flex-none px-3 py-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg text-xs font-bold hover:bg-emerald-500/20 cursor-pointer text-center transition-colors">
            All Present
          </button>
          <button onClick={() => markAll("absent")} className="flex-1 sm:flex-none px-3 py-1.5 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-lg text-xs font-bold hover:bg-rose-500/20 cursor-pointer text-center transition-colors">
            All Absent
          </button>
        </div>
      </div>

      {batch.students?.length === 0 ? (
        <div className="px-5 py-12 text-center text-sm text-white/35">No students assigned to this batch yet.</div>
      ) : isLoading ? (
        <div className="px-5 py-12 text-center text-sm text-white/35 animate-pulse font-medium">Loading attendance...</div>
      ) : filteredStudents.length === 0 ? (
        <div className="px-5 py-12 text-center text-sm text-white/35">
          No students match your search{showUnmarkedOnly ? " or filter" : ""}.
        </div>
      ) : (
        <div ref={parentRef} className="max-w-full overflow-x-hidden overflow-y-auto h-[400px]">
          <div className="w-full min-w-0">
            {/* Table Header */}
            <div className="flex flex-row items-center justify-between px-4 sm:px-5 py-3 border-b border-white/5 bg-white/[0.02] backdrop-blur sticky top-0 z-10 sm:flex-row sm:items-center sm:gap-0">
              <div className="flex-1 min-w-0 text-xs font-semibold text-white/40 uppercase tracking-wider">
                Student Name
                {(search || showUnmarkedOnly) && (
                  <span className="ml-2 normal-case font-normal text-accent-400">({filteredStudents.length}/{stats.total})</span>
                )}
              </div>
              <div className="text-xs font-semibold text-white/40 uppercase tracking-wider text-right w-auto sm:w-48 shrink-0">
                Status
              </div>
            </div>

            {/* Virtualized Body */}
            <div style={{ height: `${rowVirtualizer.getTotalSize()}px`, position: "relative" }} className="w-full min-w-0">
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const s = filteredStudents[virtualRow.index];
                return (
                  <div
                    key={s.id}
                    className="flex flex-row items-center justify-between gap-2 px-4 sm:px-5 py-2 border-b border-white/5 hover:bg-white/[0.01] transition-colors absolute top-0 left-0 w-full max-w-full box-border"
                    style={{
                      height: `${virtualRow.size}px`,
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                  >
                    <div className="flex-1 min-w-0 text-sm text-white font-semibold truncate pr-2 sm:pr-4">
                      <span className="text-white/20 mr-2 font-normal tabular-nums select-none">{virtualRow.index + 1}.</span>
                      {s.name}
                    </div>
                    <div className="flex shrink-0 gap-2 sm:gap-2 w-auto sm:w-48 justify-end">
                      <button
                        onClick={() => handleStatusChange(s.id, "present")}
                        className={`px-3 sm:px-3.5 py-2.5 sm:py-1.5 text-xs font-semibold rounded-full transition-all border cursor-pointer ${localAttendance[s.id] === "present"
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.05)]"
                            : "bg-white/5 text-white/40 border-white/5 hover:bg-white/10 hover:text-white/60"
                          }`}
                      >
                        Present
                      </button>
                      <button
                        onClick={() => handleStatusChange(s.id, "absent")}
                        className={`px-3 sm:px-3.5 py-2.5 sm:py-1.5 text-xs font-semibold rounded-full transition-all border cursor-pointer ${localAttendance[s.id] === "absent"
                            ? "bg-rose-500/10 text-rose-400 border-rose-500/20 shadow-[0_0_15px_rgba(239,68,68,0.05)]"
                            : "bg-white/5 text-white/40 border-white/5 hover:bg-white/10 hover:text-white/60"
                          }`}
                      >
                        Absent
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
