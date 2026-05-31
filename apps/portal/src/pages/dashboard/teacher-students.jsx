import { useState, useEffect } from "react";
import { useStudentsQuery } from "@/hooks/useStudents";
import { ChevronRight, Search, X, ChevronLeft, Loader2, Users } from "lucide-react";
import StudentPerformancePanel from "./student-performance";

const LIMIT = 20;

// Simple debounce hook
function useDebounce(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function TeacherStudentsPage() {
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [searchInput, setSearchInput]       = useState("");
  const [page, setPage]                     = useState(1);

  const debouncedSearch = useDebounce(searchInput, 350);

  // Reset to page 1 when search changes
  useEffect(() => { setPage(1); }, [debouncedSearch]);

  const { data, isLoading, isFetching, error } = useStudentsQuery({
    search: debouncedSearch,
    page,
    limit: LIMIT,
  });

  const students   = data?.students   ?? [];
  const total      = data?.total      ?? 0;
  const totalPages = data?.totalPages ?? 1;

  return (
    <div className="pb-24 lg:pb-0">
      {/* ── Header ── */}
      <div className="flex justify-between items-center mb-6 pb-4 border-b border-white/5">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Students</h1>
      </div>

      {/* ── Search Bar ── */}
      <div className="relative mb-5">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" />
        <input
          id="student-search"
          type="text"
          placeholder="Search by name, email or standard…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="w-full pl-9 pr-9 py-3 bg-white/[0.02] border border-white/8 rounded-xl text-sm text-white placeholder:text-white/30 outline-none focus:border-white/20 transition-all"
        />
        {/* Spinner while fetching */}
        {isFetching && !isLoading && (
          <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 animate-spin" />
        )}
        {searchInput && !isFetching && (
          <button
            onClick={() => { setSearchInput(""); setPage(1); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* ── Table Card ── */}
      <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden shadow-lg">
        
        {error && !isLoading && (
          <div className="p-8 text-center text-rose-400 font-medium bg-rose-500/10 border-b border-rose-500/20">
            Failed to load students.
          </div>
        )}

        {/* Result count + pagination info strip */}
        {!isLoading && total > 0 && (
          <div className="px-5 py-3 border-b border-white/5 bg-white/[0.01] flex items-center justify-between">
            <span className="text-xs text-white/35 font-medium">
              {debouncedSearch
                ? `${total} result${total !== 1 ? "s" : ""} for "${debouncedSearch}"`
                : `${total} student${total !== 1 ? "s" : ""}`}
            </span>
            {totalPages > 1 && (
              <span className="text-xs text-white/35 font-medium">
                Page {page} of {totalPages}
              </span>
            )}
          </div>
        )}

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-32 w-full gap-3 text-white/30">
            <Loader2 className="h-10 w-10 animate-spin text-white/60" />
            <span className="text-sm font-medium text-white/40">Loading students...</span>
          </div>
        ) : students.length === 0 ? (
          <div className="p-12 text-center">
            {debouncedSearch ? (
              <>
                <p className="text-white/35 text-sm">No students match <span className="text-white/60 font-semibold">"{debouncedSearch}"</span></p>
                <button onClick={() => { setSearchInput(""); setPage(1); }} className="mt-2 text-xs text-white/50 hover:underline">
                  Clear search
                </button>
              </>
            ) : (
              <p className="text-white/35 text-sm">No students found in your assigned batches.</p>
            )}
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <table className="w-full text-left border-collapse hidden sm:table">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.01]">
                  <th className="px-5 py-3.5 text-xs font-semibold text-white/35 uppercase tracking-wider">Name</th>
                  <th className="px-5 py-3.5 text-xs font-semibold text-white/35 uppercase tracking-wider">Standard</th>
                  <th className="px-5 py-3.5 text-xs font-semibold text-white/35 uppercase tracking-wider">Batches</th>
                  <th className="px-5 py-3.5 text-xs font-semibold text-white/35 uppercase tracking-wider">Phone</th>
                  <th className="px-5 py-3.5 text-xs font-semibold text-white/35 uppercase tracking-wider">Parent Phone</th>
                  <th className="px-5 py-3.5 w-8"></th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr
                    key={student.id}
                    id={`student-row-${student.id}`}
                    onClick={() => setSelectedStudent({ id: student.id, name: student.name })}
                    className="border-b border-white/5 last:border-0 hover:bg-white/[0.03] transition-colors cursor-pointer group"
                  >
                    <td className="px-5 py-4 text-sm text-white font-medium">
                      <div>{student.name}</div>
                      <div className="text-xs text-white/40 font-normal mt-0.5">{student.email}</div>
                    </td>
                    <td className="px-5 py-4 text-sm text-white/60">{student.standard}</td>
                    <td className="px-5 py-4 text-sm">
                      <div className="flex flex-wrap gap-1">
                        {student.batches?.length > 0 ? (
                          student.batches.map(b => (
                            <span key={b.id} className="px-2 py-0.5 text-[10px] bg-white/5 text-white/70 border border-white/8 rounded-full whitespace-nowrap">
                              {b.name}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-white/35 italic">Unassigned</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-white/60">{student.phone}</td>
                    <td className="px-5 py-4 text-sm text-white/60">{student.parentPhone}</td>
                    <td className="px-5 py-4">
                      <ChevronRight size={16} className="text-white/30 group-hover:text-white transition-colors" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile cards */}
            <div className="sm:hidden divide-y divide-white/5">
              {students.map((student) => (
                <div
                  key={student.id}
                  id={`student-card-${student.id}`}
                  onClick={() => setSelectedStudent({ id: student.id, name: student.name })}
                  className="p-4 hover:bg-white/[0.03] active:bg-white/[0.03] transition-colors cursor-pointer flex items-start gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="text-sm font-semibold text-white">{student.name}</p>
                      <span className="text-[10px] text-white/50 bg-white/5 px-2 py-0.5 border border-white/8 rounded-full shrink-0">
                        Std: {student.standard}
                      </span>
                    </div>
                    <p className="text-xs text-white/35 mb-2.5">{student.email}</p>
                    <div className="flex flex-wrap gap-1 mb-2.5">
                      {student.batches?.length > 0 ? (
                        student.batches.map(b => (
                          <span key={b.id} className="px-2 py-0.5 text-[10px] bg-white/5 text-white/70 border border-white/8 rounded-full">
                            {b.name}
                          </span>
                        ))
                      ) : (
                        <span className="text-[10px] text-white/35 italic">Unassigned</span>
                      )}
                    </div>
                    <div className="flex gap-4 text-xs text-white/60">
                      <span>{student.phone}</span>
                      <span>Parent: {student.parentPhone}</span>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-white/30 mt-1 shrink-0" />
                </div>
              ))}
            </div>

            {/* ── Pagination Controls ── */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-white/5 bg-white/[0.01]">
                <button
                  id="students-prev-page"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white/50 hover:text-white hover:bg-white/5 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                >
                  <ChevronLeft size={14} />
                  Previous
                </button>

                {/* Page numbers */}
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let p;
                    if (totalPages <= 5) { p = i + 1; }
                    else if (page <= 3) { p = i + 1; }
                    else if (page >= totalPages - 2) { p = totalPages - 4 + i; }
                    else { p = page - 2 + i; }
                    
                    return (
                      <button
                        key={p}
                        onClick={() => setPage(p)}
                        className={`w-7 h-7 text-xs rounded-lg font-semibold transition-all ${
                          p === page
                            ? "bg-white/10 text-white border border-white/10 font-bold"
                            : "text-white/40 hover:bg-white/5 hover:text-white"
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>

                <button
                  id="students-next-page"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white/50 hover:text-white hover:bg-white/5 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                >
                  Next
                  <ChevronRight size={14} />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Performance Drawer */}
      {selectedStudent && (
        <StudentPerformancePanel
          studentId={selectedStudent.id}
          studentName={selectedStudent.name}
          onClose={() => setSelectedStudent(null)}
        />
      )}
    </div>
  );
}
