import { useMemo, useState } from "react";
import { TrendingUp, Plus, Trash2, Calendar as CalendarIcon, Edit3, Eye } from "lucide-react";
import { format } from "date-fns";
import { useBatchTestsQuery, useDeleteTestMutation } from "@/hooks/useTests";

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
      <div className="flex items-center justify-center p-10 text-text-muted">
        Loading tests...
      </div>
    );
  }

  return (
    <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden shadow-lg backdrop-blur min-w-0 max-w-full">
      {/* ── Top Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between px-5 py-4 border-b border-white/5 gap-4 sm:gap-0 bg-white/[0.01]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <TrendingUp size={18} className="text-accent-400 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight truncate">Tests & Performance</h2>
            <span className="hidden sm:inline-flex px-2.5 py-0.5 bg-white/5 border border-white/5 text-white/50 text-xs rounded-full font-semibold tabular-nums">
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
            className="sm:hidden flex items-center gap-1.5 px-3 py-1.5 bg-accent-500 hover:bg-accent-600 disabled:bg-white/5 disabled:text-white/20 text-white text-xs font-semibold rounded-lg transition-all shadow-soft"
          >
            <Plus size={14} />
            Create
          </button>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          <button
            type="button"
            onClick={() => setMyTestsOnly((v) => !v)}
            className={`px-3 py-1.5 text-[11px] font-semibold rounded-lg border transition-all cursor-pointer shadow-soft whitespace-nowrap shrink-0 flex-1 sm:flex-none ${
              myTestsOnly
                ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                : "bg-white/5 text-white/40 border-white/5 hover:bg-white/10 hover:text-white/60"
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
            className="hidden sm:flex items-center gap-1.5 px-4.5 py-1.5 bg-accent-500 hover:bg-accent-600 disabled:bg-white/5 disabled:text-white/20 text-white text-sm font-semibold rounded-lg shadow-soft transition-all cursor-pointer"
          >
            <Plus size={16} />
            Create Test
          </button>
        </div>
      </div>

      {!canCreateTests && (
        <div className="px-5 py-2.5 border-b border-white/5 bg-black/10 text-xs text-white/50 leading-relaxed font-medium">
          You can <span className="text-white font-semibold">view</span> marks for every test in this batch. You can{" "}
          <span className="text-white font-semibold">create or edit</span> tests only for subjects where you are the
          assigned teacher.
        </div>
      )}

      {tests.length === 0 ? (
        <div className="px-5 py-12 text-center text-sm text-white/35 flex flex-col items-center">
          <div className="w-12 h-12 bg-white/5 border border-white/5 rounded-full flex items-center justify-center mb-3">
            <TrendingUp size={20} className="text-white/40" />
          </div>
          <p className="font-medium">No tests created for this batch yet.</p>
          {canCreateTests ? (
            <button
              type="button"
              onClick={onAssign}
              className="mt-3 text-accent-400 text-sm hover:underline font-semibold cursor-pointer"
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
        <div className="px-5 py-12 text-center text-sm text-white/35 max-w-md mx-auto">
          {myTestsOnly ? (
            <>
              <p>No tests for your subjects with this filter.</p>
              <button
                type="button"
                onClick={() => setMyTestsOnly(false)}
                className="mt-3 text-accent-400 text-sm font-semibold hover:underline cursor-pointer"
              >
                Show all tests
              </button>
            </>
          ) : null}
        </div>
      ) : (
        <div className="overflow-x-auto hidden sm:block">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/5 bg-white/[0.01]">
                <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">Test Details</th>
                <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">Subject</th>
                <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">Max Marks</th>
                <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {displayTests.map((test) => {
                const editable = canManageSubject(test.subjectName);
                return (
                  <tr key={test.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.01] transition-colors group">
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-semibold text-white">{test.title}</p>
                      <div className="flex items-center gap-1.5 mt-1 text-xs text-white/45 font-medium">
                        <CalendarIcon size={12} className="text-accent-400" />
                        {format(new Date(test.date), "MMM d, yyyy")}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-white font-semibold">{test.subjectName}</td>
                    <td className="px-5 py-3.5 text-sm text-white/60 font-medium">{test.maxMarks}</td>
                    <td className="px-5 py-3.5 text-sm text-right">
                      <div className="flex items-center justify-end gap-2.5">
                        <button
                          type="button"
                          onClick={() => onManageMarks(test.id, !editable)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 hover:border-white/20 text-white rounded-lg hover:bg-white/10 transition-all text-xs font-semibold cursor-pointer shadow-soft"
                        >
                          {editable ? <Edit3 size={14} className="text-accent-400" /> : <Eye size={14} className="text-blue-400" />}
                          {editable ? "Manage Marks" : "View Marks"}
                        </button>
                        {editable && (
                          <button
                            type="button"
                            onClick={() => handleDelete(test.id)}
                            className="text-rose-400/60 hover:text-rose-400 p-1.5 hover:bg-rose-500/10 rounded-lg border border-transparent hover:border-rose-500/10 transition-all duration-200 cursor-pointer"
                            title="Delete test"
                            disabled={deleteTestMutation.isPending}
                          >
                            <Trash2 size={15} />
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
        <div className="sm:hidden divide-y divide-border/50">
          {displayTests.map((test) => {
            const editable = canManageSubject(test.subjectName);
            return (
              <div key={test.id} className="p-4 relative">
                <div className="mb-2">
                  <p className="text-sm font-medium text-text-primary">{test.title}</p>
                  <div className="flex items-center gap-3 mt-1 text-xs text-text-muted flex-wrap">
                    <span className="flex items-center gap-1">
                      <CalendarIcon size={12} />
                      {format(new Date(test.date), "MMM d, yyyy")}
                    </span>
                    <span>Max: {test.maxMarks}</span>
                  </div>
                </div>
                <p className="text-xs font-medium text-accent-500 mb-3">{test.subjectName}</p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onManageMarks(test.id, !editable)}
                    className="flex-1 flex justify-center items-center gap-1.5 py-1.5 bg-surface border border-border text-text-secondary rounded-md text-xs font-medium"
                  >
                    {editable ? <Edit3 size={14} /> : <Eye size={14} />}
                    {editable ? "Manage Marks" : "View Marks"}
                  </button>
                  {editable && (
                    <button
                      type="button"
                      onClick={() => handleDelete(test.id)}
                      className="p-1.5 border border-border text-error/70 rounded-md"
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
        <div className="sm:hidden px-4 py-10 text-center text-sm text-text-muted">
          <p>No tests for your subjects.</p>
          <button
            type="button"
            onClick={() => setMyTestsOnly(false)}
            className="mt-3 text-accent-400 text-sm font-medium hover:underline"
          >
            Show all tests
          </button>
        </div>
      )}
    </div>
  );
}
