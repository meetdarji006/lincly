import { useState, useMemo } from "react";
import { TrendingUp, Calendar as CalendarIcon, Search, X, Filter } from "lucide-react";
import { format } from "date-fns";
import { usePaginatedStudentTestsQuery } from "@/hooks/useTests";
import { Loader2 } from "lucide-react";
import CustomSelect from "@/components/ui/CustomSelect";
import { Skeleton } from "@lincly/ui-kit";

export function StudentTestsTab({ batchId }) {
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");

  const {
    data: testsPayload,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = usePaginatedStudentTestsQuery(batchId, search || undefined, subjectFilter === "all" ? undefined : subjectFilter);

  const tests = useMemo(() => {
    return testsPayload?.pages.flatMap((page) => page.tests) || [];
  }, [testsPayload]);

  const subjects = useMemo(() => {
    return testsPayload?.pages[0]?.subjects || [];
  }, [testsPayload]);

  const subjectOptions = useMemo(() => {
    const list = [{ value: "all", label: "All Subjects" }];
    subjects.forEach((s) => {
      list.push({ value: s, label: s });
    });
    return list;
  }, [subjects]);

  if (isLoading) {
    return (
      <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden p-5 space-y-4 animate-pulse">
        <div className="flex items-center justify-between pb-4 border-b border-white/5">
          <Skeleton className="h-6 w-48 rounded-md" />
          <Skeleton className="h-4 w-12 rounded-full" />
        </div>
        <div className="space-y-4">
          <Skeleton.TableRow cols={3} />
          <Skeleton.TableRow cols={3} />
          <Skeleton.TableRow cols={3} />
          <Skeleton.TableRow cols={3} />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden min-w-0 max-w-full">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-4 sm:px-5 py-3 sm:py-4 border-b border-white/8 bg-white/[0.01]">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <TrendingUp size={18} className="text-white/60 shrink-0" />
          <h2 className="text-base sm:text-lg font-semibold text-white truncate">My Tests & Performance</h2>
          <span className="px-2 py-0.5 bg-white/5 text-white/40 text-xs rounded-full font-medium shrink-0 tabular-nums">
            {tests.length}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="px-4 sm:px-5 py-3 border-b border-white/8 bg-white/[0.015] flex flex-col sm:flex-row gap-2 sm:gap-3">
        <div className="relative flex-1 sm:flex-initial">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/30" />
          <input
            type="text"
            placeholder="Search tests or subjects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 pr-8 py-1.5 bg-white/[0.02] border border-white/8 rounded-lg text-xs text-white placeholder:text-white/20 outline-none focus:border-white/20 w-full sm:w-56 transition-all duration-300"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-white/30 hover:text-white cursor-pointer"
            >
              <X size={12} />
            </button>
          )}
        </div>
        {subjects.length > 1 && (
          <CustomSelect
            value={subjectFilter}
            onChange={setSubjectFilter}
            options={subjectOptions}
            placeholder="All Subjects"
            variant="sm"
            leftIcon={<Filter size={13} />}
            className="w-full sm:w-44"
          />
        )}
      </div>

      {tests.length === 0 ? (
        <div className="px-4 py-12 text-center text-sm text-white/35 font-light flex flex-col items-center">
          <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mb-3 border border-white/8">
            <TrendingUp size={20} className="text-white/40" />
          </div>
          <p>{search || subjectFilter !== "all" ? "No tests match your filters." : "No tests conducted for this batch yet."}</p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="overflow-x-auto hidden sm:block">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-white/8 bg-white/[0.01]">
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Test Details</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Subject</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider text-right">Marks Obtained</th>
                </tr>
              </thead>
              <tbody>
                {tests.map((test) => {
                  const hasMarks = test.marksObtained !== null && test.marksObtained !== undefined;
                  const scorePercentage = hasMarks && test.maxMarks > 0 ? Math.round((test.marksObtained / test.maxMarks) * 100) : (hasMarks ? 0 : null);

                  return (
                    <tr key={test.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.01] transition-colors group">
                      <td className="px-5 py-3.5">
                        <p className="text-sm font-semibold text-white/80">{test.title}</p>
                        <div className="flex items-center gap-1 mt-0.5 text-xs text-white/35">
                          <CalendarIcon size={12} />
                          {format(new Date(test.date), "MMM d, yyyy")}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-white/80 font-medium">{test.subjectName}</td>
                      <td className="px-5 py-3.5 text-sm text-right">
                        {hasMarks ? (
                          <div className="flex flex-col items-end gap-1">
                            <span className="font-semibold text-white/80">
                              {test.marksObtained} <span className="text-white/35 font-normal">/ {test.maxMarks}</span>
                            </span>
                            <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold border ${
                              scorePercentage >= 80 
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                                : scorePercentage >= 50 
                                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' 
                                  : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                            }`}>
                              {scorePercentage}%
                            </span>
                            {test.remarks && <span className="text-xs text-white/40 italic">{test.remarks}</span>}
                          </div>
                        ) : (
                          <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-white/5 border border-white/5 text-white/40 italic">Pending</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="sm:hidden divide-y divide-white/5">
            {tests.map((test) => {
              const hasMarks = test.marksObtained !== null && test.marksObtained !== undefined;
              const scorePercentage = hasMarks && test.maxMarks > 0 ? Math.round((test.marksObtained / test.maxMarks) * 100) : (hasMarks ? 0 : null);

              return (
                <div key={test.id} className="p-4 relative hover:bg-white/[0.005]">
                  <div className="mb-2">
                    <p className="text-sm font-semibold text-white/80">{test.title}</p>
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-white/35 flex-wrap">
                      <span className="flex items-center gap-1">
                        <CalendarIcon size={12} />
                        {format(new Date(test.date), "MMM d, yyyy")}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-3">
                    <p className="text-xs font-semibold text-white/50">{test.subjectName}</p>
                    <div className="text-right text-sm">
                      {hasMarks ? (
                        <div className="flex flex-col items-end gap-1">
                          <span className="font-semibold text-white/80 text-xs">
                            {test.marksObtained} <span className="text-white/35 font-normal text-[10px]">/ {test.maxMarks}</span>
                          </span>
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                            scorePercentage >= 80 
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                              : scorePercentage >= 50 
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' 
                                : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          }`}>
                            {scorePercentage}%
                          </span>
                          {test.remarks && <span className="text-[10px] text-white/30 mt-0.5 italic">{test.remarks}</span>}
                        </div>
                      ) : (
                        <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/5 border border-white/5 text-white/40 italic">Pending</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Load More */}
          {hasNextPage && (
            <div className="flex justify-center py-4 border-t border-white/8">
              <button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="px-6 py-1.5 bg-white/5 border border-white/8 hover:bg-white/10 text-sm font-semibold rounded-lg transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer text-white"
              >
                {isFetchingNextPage ? (
                  <><Loader2 className="w-4 h-4 animate-spin text-white/50" /> Loading...</>
                ) : (
                  "Load More"
                )}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
