import { useState, useMemo } from "react";
import { Users, Plus, Edit2, Trash2, Search, X, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useBatchStudentsQuery } from "@/hooks/useStudents";
import { Skeleton } from "@lincly/ui-kit";

const PAGE_SIZE = 10;

export function StudentsTab({ batch, onAssign, onRemove, onEdit }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching } = useBatchStudentsQuery({
    batchId: batch.id,
    search,
    page,
    limit: PAGE_SIZE,
  });

  const students = data?.students ?? [];
  const totalPages = data?.totalPages ?? 1;
  const total = data?.total ?? 0;

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  return (
    <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden shadow-lg backdrop-blur">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/5 bg-white/[0.01]">
        <div className="flex items-center gap-2 sm:gap-3">
          <Users size={18} className="text-accent-400" />
          <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">Students</h2>
          <span className="px-2.5 py-0.5 bg-white/5 border border-white/5 text-white/50 text-xs rounded-full font-semibold">
            {total}
          </span>
        </div>
        <button
          onClick={onAssign}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold text-accent-400 hover:text-white bg-accent-400/10 hover:bg-accent-500 border border-accent-400/20 hover:border-accent-400 rounded-lg transition-all duration-200 cursor-pointer shadow-soft"
        >
          <Plus size={14} />
          <span className="hidden sm:inline">Add Student</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>

      {/* Search */}
      <div className="px-5 py-3.5 border-b border-white/5 bg-black/10">
        <div className="relative max-w-xs">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
          <input
            type="text"
            placeholder="Search students..."
            value={search}
            onChange={handleSearchChange}
            className="pl-9 pr-8 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs text-white placeholder-white/20 outline-none focus:border-accent-400 focus:ring-1 focus:ring-accent-400/20 w-full transition-all"
          />
          {search && (
            <button
              type="button"
              onClick={() => { setSearch(""); setPage(1); }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="w-full">
          <div className="hidden sm:block">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton.TableRow key={i} cols={4} />
            ))}
          </div>
          <div className="sm:hidden space-y-4 p-4 border-t border-white/5">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton.Card key={i} height={100} />
            ))}
          </div>
        </div>
      ) : students.length === 0 ? (
        <div className="px-5 py-12 text-center text-sm text-white/35">
          {search ? "No students match your search." : "No students assigned to this batch yet."}
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="overflow-x-auto hidden sm:block">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.01]">
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">Name</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">Email</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">Phone</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.01] transition-colors group">
                    <td className="px-5 py-3.5 text-sm text-white font-semibold">{s.name}</td>
                    <td className="px-5 py-3.5 text-sm text-white/60 font-medium">{s.email}</td>
                    <td className="px-5 py-3.5 text-sm text-white/50">{s.phone}</td>
                    <td className="px-5 py-3.5 text-sm text-right">
                      <div className="flex items-center justify-end gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => onEdit(s)}
                          className="text-white/40 hover:text-accent-400 p-1.5 hover:bg-white/5 rounded-lg border border-transparent hover:border-white/5 transition-all duration-200 cursor-pointer"
                          title="Edit student"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => onRemove(s.id)}
                          className="text-rose-400/60 hover:text-rose-400 p-1.5 hover:bg-rose-500/10 rounded-lg border border-transparent hover:border-rose-500/10 transition-all duration-200 cursor-pointer"
                          title="Remove from batch"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="sm:hidden divide-y divide-white/5">
            {students.map((s) => (
              <div key={s.id} className="p-4 relative hover:bg-white/[0.01] transition-all">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-semibold text-white pr-16">{s.name}</p>
                </div>
                <p className="text-xs text-white/50">{s.email}</p>
                <div className="flex gap-4 mt-2 text-xs text-white/40">
                  <span>{s.phone}</span>
                </div>
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <button
                    onClick={() => onEdit(s)}
                    className="text-white/40 hover:text-accent-400 p-1.5 bg-white/5 border border-white/10 hover:border-white/20 rounded-lg cursor-pointer transition-all"
                    aria-label="Edit student"
                  >
                    <Edit2 size={13} />
                  </button>
                  <button
                    onClick={() => onRemove(s.id)}
                    className="text-rose-400/60 hover:text-rose-400 p-1.5 bg-white/5 border border-white/10 hover:border-rose-500/10 rounded-lg cursor-pointer transition-all"
                    aria-label="Remove from batch"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-4 border-t border-white/5 bg-white/[0.01]">
              <span className="text-xs text-white/35 font-medium">
                Page {page} of {totalPages} ({total} students)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1 || isFetching}
                  className="p-1.5 rounded-lg border border-white/10 text-white/40 hover:text-white hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent transition-all cursor-pointer"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages || isFetching}
                  className="p-1.5 rounded-lg border border-white/10 text-white/40 hover:text-white hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent transition-all cursor-pointer"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
