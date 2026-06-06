import { useState, useEffect, useMemo } from "react";
import { useStudentsQuery } from "@/hooks/useStudents";
import { ChevronRight, ChevronLeft, Users } from "lucide-react";
import StudentPerformancePanel from "./student-performance";
import { PageHeader, FilterBar, DataTable, EmptyState } from "@lincly/ui-kit";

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

  const { data, isLoading, error } = useStudentsQuery({
    search: debouncedSearch,
    page,
    limit: LIMIT,
  });

  const students   = data?.students   ?? [];
  const total      = data?.total      ?? 0;
  const totalPages = data?.totalPages ?? 1;

  const columns = [
    {
      key: "name",
      header: "Name",
      render: (student) => (
        <div>
          <div className="text-white font-semibold">{student.name}</div>
          <div className="text-xs text-white/40 font-normal mt-0.5">{student.email}</div>
        </div>
      ),
    },
    {
      key: "standard",
      header: "Standard",
    },
    {
      key: "batches",
      header: "Batches",
      render: (student) => (
        <div className="flex flex-wrap gap-1">
          {student.batches?.length > 0 ? (
            student.batches.map(b => (
              <span key={b.id} className="px-2 py-0.5 text-[10px] bg-white/5 text-white/70 border border-white/5 rounded-full whitespace-nowrap">
                {b.name}
              </span>
            ))
          ) : (
            <span className="text-xs text-white/35 italic">Unassigned</span>
          )}
        </div>
      ),
    },
    {
      key: "phone",
      header: "Phone",
    },
    {
      key: "parentPhone",
      header: "Parent Phone",
    },
  ];

  const emptyState = (
    <EmptyState
      icon={Users}
      title="No students found"
      description={
        debouncedSearch
          ? `No students match "${debouncedSearch}"`
          : "No students found in your assigned batches."
      }
      action={
        debouncedSearch && (
          <button
            onClick={() => {
              setSearchInput("");
              setPage(1);
            }}
            className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg text-sm font-semibold transition-colors cursor-pointer"
          >
            Clear Search
          </button>
        )
      }
    />
  );

  return (
    <div className="pb-24 lg:pb-0 space-y-6">
      {/* ── Header ── */}
      <PageHeader
        title="Students"
        description="View and manage enrolled students across your assigned batches."
      />

      {/* ── Search Bar ── */}
      <FilterBar className="bg-black-2 border border-white/5 p-4 sm:p-5 rounded-xl shadow-sm">
        <FilterBar.Search
          label="Search Students"
          placeholder="Search by name, email or standard…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
      </FilterBar>

      {error && !isLoading && (
        <div className="p-4 text-center text-rose-400 font-medium bg-rose-500/10 border border-rose-500/20 rounded-xl">
          Failed to load students. Please refresh or verify authorization.
        </div>
      )}

      {/* Result count strip */}
      {!isLoading && total > 0 && (
        <div className="flex items-center justify-between text-xs text-white/35 font-medium px-2">
          <span>
            {debouncedSearch
              ? `${total} result${total !== 1 ? "s" : ""} for "${debouncedSearch}"`
              : `${total} student${total !== 1 ? "s" : ""}`}
          </span>
          {totalPages > 1 && (
            <span>
              Page {page} of {totalPages}
            </span>
          )}
        </div>
      )}

      {/* ── DataTable ── */}
      <DataTable
        columns={columns}
        data={students}
        isLoading={isLoading}
        emptyState={emptyState}
        onRowClick={(student) => setSelectedStudent({ id: student.id, name: student.name })}
        rowKey="id"
      />

      {/* ── Pagination Controls ── */}
      {!isLoading && totalPages > 1 && (
        <div className="flex items-center justify-between px-5 py-3 border border-white/5 bg-black-2 rounded-xl mt-6">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-white/5 bg-white/5 text-white/60 hover:text-white hover:bg-white/10 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer"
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
                  className={`w-7 h-7 text-xs rounded-lg font-semibold transition-all cursor-pointer ${
                    p === page
                      ? "bg-accent-400/20 text-accent-400 border border-accent-400/30 font-bold"
                      : "text-white/40 border border-transparent hover:bg-white/5 hover:text-white"
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>

          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-white/5 bg-white/5 text-white/60 hover:text-white hover:bg-white/10 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer"
          >
            Next
            <ChevronRight size={14} />
          </button>
        </div>
      )}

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
