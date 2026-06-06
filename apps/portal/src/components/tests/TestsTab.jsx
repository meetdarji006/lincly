import { useMemo, useState } from "react";
import { TrendingUp, Plus, Trash2, Calendar as CalendarIcon, Edit3, Eye } from "lucide-react";
import { format } from "date-fns";
import { useBatchTestsQuery, useDeleteTestMutation } from "@/hooks/useTests";
import { Skeleton } from "@lincly/ui-kit";

export function TestsTab({ batchId, managedSubjectNames, onAssign, onManageMarks }) {
  const { data: tests = [], isLoading } = useBatchTestsQuery(batchId);
  const deleteTestMutation = useDeleteTestMutation();
  const [myTestsOnly, setMyTestsOnly] = useState(false);

  const canManageSubject = (subjectName) =>
    managedSubjectNames.has((subjectName ?? "").trim().toLowerCase());
  const canCreateTests = managedSubjectNames.size > 0;

  const displayTests = useMemo(() => {
    if (!myTestsOnly) return tests;
    const norm = (n) => (n ?? "").trim().toLowerCase();
    return tests.filter((t) => managedSubjectNames.has(norm(t.subjectName)));
  }, [tests, myTestsOnly, managedSubjectNames]);

  const handleDelete = (testId) => {
    if (confirm("Are you sure you want to delete this test and all associated marks?")) {
      deleteTestMutation.mutate({ batchId, testId });
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden p-5 space-y-4 animate-pulse">
        <div className="flex items-center justify-between pb-4 border-b border-white/5">
          <Skeleton className="h-6 w-48 rounded-md" />
          <Skeleton className="h-8 w-24 rounded-lg" />
        </div>
        <div className="space-y-4">
          <Skeleton.TableRow cols={4} />
          <Skeleton.TableRow cols={4} />
          <Skeleton.TableRow cols={4} />
          <Skeleton.TableRow cols={4} />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden min-w-0 max-w-full">
      {/* ── Top Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 sm:px-5 py-4 border-b border-white/8 gap-4 sm:gap-0 bg-white/[0.01]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <TrendingUp size={18} className="text-white/60 shrink-0" />
            <h2 className="text-base sm:text-lg font-semibold text-white truncate">Tests & Performance</h2>
            <span className="hidden sm:inline-flex px-2 py-0.5 bg-white/5 text-white/40 text-xs rounded-full font-medium tabular-nums">
              {displayTests.length}
              {myTestsOnly && tests.length !== displayTests.length ? (
                <span className="text-white/30 font-normal">/{tests.length}</span>
              ) : null}
            </span>
          </div>
          {/* Mobile Create Button */}
          <button
            type="button"
            onClick={onAssign}
            disabled={!canCreateTests}
            className="sm:hidden flex items-center gap-1.5 px-3 py-1.5 bg-white text-black text-xs font-semibold rounded-lg transition-all disabled:opacity-50 cursor-pointer"
          >
            <Plus size={14} />
            Create
          </button>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          <button
            type="button"
            onClick={() => setMyTestsOnly((v) => !v)}
            className={`px-3 py-1.5 text-[11px] font-semibold rounded-lg border transition-all cursor-pointer whitespace-nowrap shrink-0 flex-1 sm:flex-none ${
              myTestsOnly
                ? "bg-white/10 text-white border-white/20"
                : "bg-white/5 text-white/50 border-white/8 hover:bg-white/10 hover:text-white"
            }`}
          >
            {myTestsOnly ? "All Tests" : "My tests only"}
          </button>
          {/* Desktop Create Button */}
          <button
            type="button"
            onClick={onAssign}
            disabled={!canCreateTests}
            title={
              canCreateTests
                ? undefined
                : "You can only create tests for subjects you are assigned to teach in this batch"
            }
            className="hidden sm:flex items-center gap-1.5 px-4 py-1.5 bg-white text-black hover:bg-white/90 text-sm font-semibold rounded-lg transition-all duration-300 disabled:opacity-50 shrink-0 cursor-pointer"
          >
            <Plus size={16} />
            Create Test
          </button>
        </div>
      </div>

      {!canCreateTests && (
        <div className="px-4 sm:px-5 py-2.5 border-b border-white/8 bg-white/[0.01] text-xs text-white/50 leading-relaxed">
          You can <span className="text-white font-medium">view</span> marks for every test in this batch. You can{" "}
          <span className="text-white font-medium">create or edit</span> tests only for subjects where you are the
          assigned teacher.
        </div>
      )}

      {tests.length === 0 ? (
        <div className="px-4 py-12 text-center text-sm text-white/35 font-light flex flex-col items-center">
          <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mb-3 border border-white/8">
            <TrendingUp size={20} className="text-white/40" />
          </div>
          <p>No tests created for this batch yet.</p>
          {canCreateTests ? (
            <button
              type="button"
              onClick={onAssign}
              className="mt-3 text-white/60 hover:text-white text-xs font-semibold px-3 py-1.5 bg-white/5 border border-white/8 rounded-lg transition-all cursor-pointer"
            >
              Create your first test
            </button>
          ) : (
            <p className="mt-3 text-xs max-w-sm text-white/30">
              Ask your institute admin to assign you as the teacher for a subject in this batch to add tests.
            </p>
          )}
        </div>
      ) : displayTests.length === 0 ? (
        <div className="px-4 py-12 text-center text-sm text-white/35 font-light max-w-md mx-auto">
          {myTestsOnly ? (
            <>
              <p className="mb-3">No tests for your subjects with this filter.</p>
              <button
                type="button"
                onClick={() => setMyTestsOnly(false)}
                className="text-white/60 hover:text-white text-xs font-semibold px-3 py-1.5 bg-white/5 border border-white/8 rounded-lg transition-all cursor-pointer"
              >
                Show all tests
              </button>
            </>
          ) : null}
        </div>
      ) : (
        <div className="overflow-x-auto hidden sm:block">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/8 bg-white/[0.01]">
                <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Test Details</th>
                <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Subject</th>
                <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Max Marks</th>
                <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {displayTests.map((test) => {
                const editable = canManageSubject(test.subjectName);
                return (
                  <tr key={test.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.01] transition-colors group">
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-medium text-white/80">{test.title}</p>
                      <div className="flex items-center gap-1 mt-0.5 text-xs text-white/35">
                        <CalendarIcon size={12} />
                        {format(new Date(test.date), "MMM d, yyyy")}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-white/80 font-medium">{test.subjectName}</td>
                    <td className="px-5 py-3.5 text-sm text-white/50">{test.maxMarks}</td>
                    <td className="px-5 py-3.5 text-sm text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onManageMarks(test.id, !editable)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/8 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors text-xs font-medium cursor-pointer"
                        >
                          {editable ? <Edit3 size={14} /> : <Eye size={14} />}
                          {editable ? "Manage Marks" : "View Marks"}
                        </button>
                        {editable && (
                          <button
                            type="button"
                            onClick={() => handleDelete(test.id)}
                            className="text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/20 transition-all p-1.5 rounded-lg cursor-pointer"
                            title="Delete test"
                            disabled={deleteTestMutation.isPending}
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tests.length > 0 && displayTests.length > 0 && (
        <div className="sm:hidden divide-y divide-white/5">
          {displayTests.map((test) => {
            const editable = canManageSubject(test.subjectName);
            return (
              <div key={test.id} className="p-4 relative hover:bg-white/[0.005]">
                <div className="mb-2">
                  <p className="text-sm font-medium text-white/80">{test.title}</p>
                  <div className="flex items-center gap-3 mt-1.5 text-xs text-white/35 flex-wrap">
                    <span className="flex items-center gap-1">
                      <CalendarIcon size={12} />
                      {format(new Date(test.date), "MMM d, yyyy")}
                    </span>
                    <span>Max: {test.maxMarks}</span>
                  </div>
                </div>
                <p className="text-xs font-semibold text-white/60 mb-3">{test.subjectName}</p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onManageMarks(test.id, !editable)}
                    className="flex-1 flex justify-center items-center gap-1.5 py-1.5 bg-white/5 border border-white/8 text-white/70 hover:text-white hover:bg-white/10 rounded-lg text-xs font-medium cursor-pointer"
                  >
                    {editable ? <Edit3 size={14} /> : <Eye size={14} />}
                    {editable ? "Manage Marks" : "View Marks"}
                  </button>
                  {editable && (
                    <button
                      type="button"
                      onClick={() => handleDelete(test.id)}
                      className="p-1.5 text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/20 rounded-lg cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tests.length > 0 && displayTests.length === 0 && myTestsOnly && (
        <div className="sm:hidden px-4 py-12 text-center text-sm text-white/35 font-light">
          <p>No tests for your subjects.</p>
          <button
            type="button"
            onClick={() => setMyTestsOnly(false)}
            className="text-white/60 hover:text-white text-xs font-semibold px-3 py-1.5 bg-white/5 border border-white/8 rounded-lg transition-all cursor-pointer"
          >
            Show all tests
          </button>
        </div>
      )}
    </div>
  );
}
