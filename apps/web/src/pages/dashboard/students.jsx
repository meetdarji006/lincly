import { useState, useEffect, useCallback } from "react";
import { useStudentsQuery, useCreateStudentMutation } from "@/hooks/useStudents";
import { UserPlus, ChevronRight, Search, X, ChevronLeft, Loader2 } from "lucide-react";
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

export default function StudentsList() {
  const { mutate: createStudent, isPending } = useCreateStudentMutation();
  const [isModalOpen, setIsModalOpen]       = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [searchInput, setSearchInput]       = useState("");
  const [page, setPage]                     = useState(1);

  const debouncedSearch = useDebounce(searchInput, 350);

  // Reset to page 1 when search changes
  useEffect(() => { setPage(1); }, [debouncedSearch]);

  const { data, isLoading, isFetching } = useStudentsQuery({
    search: debouncedSearch,
    page,
    limit: LIMIT,
  });

  const students   = data?.students   ?? [];
  const total      = data?.total      ?? 0;
  const totalPages = data?.totalPages ?? 1;

  const [formData, setFormData] = useState({
    name: "", email: "", phone: "", parentName: "", parentPhone: "", standard: ""
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    createStudent(formData, {
      onSuccess: () => {
        setIsModalOpen(false);
        setFormData({ name: "", email: "", phone: "", parentName: "", parentPhone: "", standard: "" });
      },
    });
  };

  return (
    <div>
      {/* ── Header ── */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">Students</h1>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-white/90 text-black rounded-lg text-sm font-medium transition-colors"
        >
          <UserPlus size={15} />
          <span className="hidden sm:inline">Add Student</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>

      {/* ── Search Bar ── */}
      <div className="relative mb-4">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" />
        <input
          id="student-search"
          type="text"
          placeholder="Search by name, email or standard…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="w-full pl-9 pr-9 py-2.5 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-colors"
        />
        {/* Spinner while fetching */}
        {isFetching && !isLoading && (
          <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 animate-spin" />
        )}
        {searchInput && !isFetching && (
          <button
            onClick={() => { setSearchInput(""); setPage(1); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* ── Table Card ── */}
      <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden">

        {/* Result count + pagination info strip */}
        {!isLoading && total > 0 && (
          <div className="px-5 py-2.5 border-b border-white/8 bg-white/[0.01] flex items-center justify-between">
            <span className="text-xs text-white/35">
              {debouncedSearch
                ? `${total} result${total !== 1 ? "s" : ""} for "${debouncedSearch}"`
                : `${total} student${total !== 1 ? "s" : ""}`}
            </span>
            {totalPages > 1 && (
              <span className="text-xs text-white/35">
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
          <div className="p-8 text-center">
            {debouncedSearch ? (
              <>
                <p className="text-white/35 text-sm">No students match <span className="text-white font-medium">"{debouncedSearch}"</span></p>
                <button onClick={() => { setSearchInput(""); setPage(1); }} className="mt-2 text-xs text-white/50 hover:text-white hover:underline transition-colors">
                  Clear search
                </button>
              </>
            ) : (
              <p className="text-white/35 text-sm">No students found. Add one to get started.</p>
            )}
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <table className="w-full text-left border-collapse hidden sm:table">
              <thead>
                <tr className="border-b border-white/8 bg-white/[0.01]">
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Name</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Standard</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Batches</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Phone</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Parent Phone</th>
                  <th className="px-5 py-3 w-8"></th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr
                    key={student.id}
                    id={`student-row-${student.id}`}
                    onClick={() => setSelectedStudent({ id: student.id, name: student.name })}
                    className="border-b border-white/5 last:border-0 hover:bg-white/[0.015] transition-colors cursor-pointer group"
                  >
                    <td className="px-5 py-3.5 text-sm text-white font-medium">
                      <div>{student.name}</div>
                      <div className="text-xs text-white/35 font-normal mt-0.5">{student.email}</div>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-white/50">{student.standard}</td>
                    <td className="px-5 py-3.5 text-sm">
                      <div className="flex flex-wrap gap-1.5">
                        {student.batches?.length > 0 ? (
                          student.batches.map(b => (
                            <span key={b.id} className="px-2 py-0.5 text-[10px] font-semibold bg-white/10 text-white/70 border border-white/10 rounded-md whitespace-nowrap">
                              {b.name}
                            </span>
                          ))
                        ) : (
                          <span className="px-2 py-0.5 text-[10px] bg-white/5 text-white/30 border border-white/5 rounded-md whitespace-nowrap italic">Unassigned</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-white/50">{student.phone}</td>
                    <td className="px-5 py-3.5 text-sm text-white/50">{student.parentPhone}</td>
                    <td className="px-5 py-3.5">
                      <ChevronRight size={15} className="text-white/20 group-hover:text-white/50 transition-colors" />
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
                  className="p-4 hover:bg-white/[0.015] active:bg-white/[0.025] transition-colors cursor-pointer flex items-start gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="text-sm font-medium text-white">{student.name}</p>
                      <span className="text-[10px] font-semibold text-white/50 bg-white/5 border border-white/5 px-2 py-0.5 rounded-md shrink-0">
                        Std: {student.standard}
                      </span>
                    </div>
                    <p className="text-xs text-white/35 mb-2.5">{student.email}</p>
                    <div className="flex flex-wrap gap-1.5 mb-2.5">
                      {student.batches?.length > 0 ? (
                        student.batches.map(b => (
                          <span key={b.id} className="px-2 py-0.5 text-[10px] font-semibold bg-white/10 text-white/70 border border-white/10 rounded-md">
                            {b.name}
                          </span>
                        ))
                      ) : (
                        <span className="px-2 py-0.5 text-[10px] bg-white/5 text-white/30 border border-white/5 rounded-md italic">Unassigned</span>
                      )}
                    </div>
                    <div className="flex gap-4 text-xs text-white/50">
                      <span>{student.phone}</span>
                      <span>Parent: {student.parentPhone}</span>
                    </div>
                  </div>
                  <ChevronRight size={15} className="text-white/20 mt-1 shrink-0" />
                </div>
              ))}
            </div>

            {/* ── Pagination Controls ── */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-white/8 bg-white/[0.01]">
                <button
                  id="students-prev-page"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white/50 hover:text-white hover:bg-white/5 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft size={14} />
                  Previous
                </button>

                {/* Page numbers */}
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let p;
                    if (totalPages <= 5) {
                      p = i + 1;
                    } else if (page <= 3) {
                      p = i + 1;
                    } else if (page >= totalPages - 2) {
                      p = totalPages - 4 + i;
                    } else {
                      p = page - 2 + i;
                    }
                    return (
                      <button
                        key={p}
                        onClick={() => setPage(p)}
                        className={`w-7 h-7 text-xs rounded-lg font-medium transition-colors ${
                          p === page
                            ? "bg-white text-black font-semibold"
                            : "text-white/50 hover:bg-white/5 hover:text-white"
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
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white/50 hover:text-white hover:bg-white/5 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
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

      {/* Add Student Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center z-50 p-4">
          <div className="bg-[#0a0a0a] border border-white/8 rounded-2xl w-full sm:max-w-lg p-6 animate-scale-in max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold text-white mb-4">Add New Student</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-white/50 mb-1">Full Name</label>
                <input type="text" required placeholder="e.g. John Doe" value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20" />
              </div>
              <div>
                <label className="block text-sm font-medium text-white/50 mb-1">Email Address</label>
                <input type="email" required placeholder="e.g. john@example.com" value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-white/50 mb-1">Phone Number</label>
                  <input type="tel" required placeholder="e.g. +91 98765 43210" value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/50 mb-1">Standard / Level</label>
                  <input type="text" required placeholder="e.g. 10th" value={formData.standard}
                    onChange={(e) => setFormData({ ...formData, standard: e.target.value })}
                    className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-white/50 mb-1">Parent's Name</label>
                  <input type="text" required placeholder="e.g. Robert Doe" value={formData.parentName}
                    onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                    className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/50 mb-1">Parent's Phone</label>
                  <input type="tel" required placeholder="e.g. +91 98765 43210" value={formData.parentPhone}
                    onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
                    className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20" />
                </div>
              </div>
              <div className="flex gap-3 mt-6 pt-4 border-t border-white/5">
                <button type="button" onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 rounded-lg border border-white/8 text-white/50 hover:text-white hover:bg-white/5 transition-colors text-sm">
                  Cancel
                </button>
                <button type="submit" disabled={isPending}
                  className="flex-1 py-2.5 rounded-lg bg-white text-black font-medium hover:bg-white/90 transition-colors disabled:opacity-50 text-sm">
                  {isPending ? "Adding..." : "Add Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
