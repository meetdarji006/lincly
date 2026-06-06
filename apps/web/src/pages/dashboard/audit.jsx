import React, { useState, useEffect } from "react";
import { useAuditLogsQuery } from "@/hooks/useAudit";
import {
  History, Shield, Calendar, Globe, User, Eye, X,
  ChevronLeft, ChevronRight, Loader2, ArrowRight,
  Sparkles, FileText, CheckCircle2, AlertCircle, Award, BookOpen, UserCog, IndianRupee, Layers
} from "lucide-react";
import { PageHeader, FilterBar, Modal, Skeleton } from "@lincly/ui-kit";

const LIMIT = 20;

function getActionLabel(action) {
  const parts = action.split(".");
  const verb = parts[parts.length - 1];
  switch (verb) {
    case "create": return "Created";
    case "update": return "Updated";
    case "delete": return "Deleted";
    case "assign": return "Assigned";
    case "remove": return "Removed";
    case "save": return "Saved";
    case "upload": return "Uploaded";
    case "bulk_set": return "Bulk Configured";
    case "approve": return "Approved";
    case "reject": return "Rejected";
    default: return verb;
  }
}

function formatAuditLog(log) {
  const { action, metadata = {} } = log;
  const safeMeta = metadata || {};

  switch (action) {
    case "student.create":
      return (
        <span>
          Created student <strong className="text-white font-semibold">{safeMeta.studentName || "unknown"}</strong>
          {safeMeta.email && <span className="text-white/40 text-xs font-normal"> ({safeMeta.email})</span>}
        </span>
      );
    case "student.update":
      return <span>Updated student registration & details</span>;
    case "student.approve":
      return (
        <span>
          Approved student <strong className="text-white font-semibold">{safeMeta.studentName || "unknown"}</strong>
          {safeMeta.email && <span className="text-white/40 text-xs font-normal"> ({safeMeta.email})</span>}
        </span>
      );
    case "student.reject":
      return (
        <span>
          Rejected join request from <strong className="text-white font-semibold">{safeMeta.studentName || "unknown"}</strong>
          {safeMeta.email && <span className="text-white/40 text-xs font-normal"> ({safeMeta.email})</span>}
        </span>
      );
    case "student.delete":
      return (
        <span>
          Permanently deleted student <strong className="text-white font-semibold">{safeMeta.studentName || "unknown"}</strong>
          {safeMeta.email && <span className="text-white/40 text-xs font-normal"> ({safeMeta.email})</span>}
        </span>
      );
    case "teacher.create":
      return (
        <span>
          Registered teacher <strong className="text-white font-semibold">{safeMeta.teacherName || "unknown"}</strong>
          {safeMeta.email && <span className="text-white/40 text-xs font-normal"> ({safeMeta.email})</span>}
        </span>
      );
    case "batch.create":
      return <span>Created batch <strong className="text-white font-semibold">{safeMeta.batchName || "unknown"}</strong></span>;
    case "batch.update":
      return <span>Updated configuration of batch <strong className="text-white font-semibold">{safeMeta.batchName || "unknown"}</strong></span>;
    case "batch.student.assign":
      return <span>Assigned <strong className="text-white font-semibold">{safeMeta.count || 0} students</strong> to batch</span>;
    case "batch.teacher.assign":
      return <span>Assigned <strong className="text-white font-semibold">{safeMeta.count || 0} teachers</strong> to batch</span>;
    case "batch.student.remove":
      return <span>Removed student from batch</span>;
    case "batch.teacher.remove":
      return <span>Removed teacher from batch</span>;
    case "batch.subject.assign":
      return (
        <span>
          Assigned subject <strong className="text-white font-semibold">{safeMeta.subjectName || "unknown"}</strong> to batch
        </span>
      );
    case "batch.subject.remove":
      return <span>Removed subject from batch</span>;
    case "test.create":
      return (
        <span>
          Created test <strong className="text-white font-semibold">{safeMeta.testName || "unknown"}</strong>
          {safeMeta.subjectName && <span> for <strong className="text-white/70 font-medium">{safeMeta.subjectName}</strong></span>}
        </span>
      );
    case "test.delete":
      return <span>Deleted a test record</span>;
    case "test.marks.save":
      return (
        <span>
          Saved subject test marks for <strong className="text-white font-semibold">{safeMeta.count || 0} students</strong>
        </span>
      );
    case "assignment.create":
      return (
        <span>
          Created assignment <strong className="text-white font-semibold">{safeMeta.title || "unknown"}</strong>
        </span>
      );
    case "assignment.delete":
      return <span>Deleted assignment</span>;
    case "assignment.completions.save":
      return (
        <span>
          Updated assignment completions for <strong className="text-white font-semibold">{safeMeta.count || 0} students</strong>
        </span>
      );
    case "attendance.save":
      return (
        <span>
          Marked attendance ledger for <strong className="text-white font-semibold">{safeMeta.count || 0} students</strong>
          {safeMeta.date && <span className="text-white/40 text-xs font-normal"> on {new Date(safeMeta.date).toLocaleDateString()}</span>}
        </span>
      );
    case "fee.create":
      return (
        <span>
          Created invoice/fee record for period <strong className="text-white font-semibold">{safeMeta.feePeriod || "unknown"}</strong>
          {safeMeta.amount && <span> of <strong className="text-white/70 font-medium">₹{Number(safeMeta.amount).toLocaleString("en-IN")}</strong></span>}
        </span>
      );
    case "fee.update":
      return <span>Updated individual student fee ledger / status</span>;
    case "fee.bulk_set":
      return (
        <span>
          Configured bulk fee period <strong className="text-white font-semibold">{safeMeta.feePeriod || "unknown"}</strong>
          {safeMeta.amount && <span> (₹{Number(safeMeta.amount).toLocaleString("en-IN")})</span>}
          <span> for <strong className="text-white/70 font-medium">{safeMeta.count || 0} students</strong></span>
        </span>
      );
    case "material.upload":
      return (
        <span>
          Uploaded file <strong className="text-white font-semibold">{safeMeta.fileName || "unknown"}</strong>
          {safeMeta.fileType && <span className="text-white/40 text-xs font-normal"> ({safeMeta.fileType})</span>}
        </span>
      );
    case "material.delete":
      return <span>Deleted material file</span>;
    default:
      return <span>Performed action <code className="bg-white/10 px-1 py-0.5 rounded text-white/80 font-mono text-xs">{action}</code></span>;
  }
}

function getEntityIcon(type) {
  if (type.startsWith("batch")) return BookOpen;
  if (type.startsWith("student")) return User;
  if (type.startsWith("teacher")) return UserCog;
  if (type.startsWith("fee")) return IndianRupee;
  if (type.startsWith("test")) return Award;
  if (type === "attendance") return CheckCircle2;
  if (type === "material") return FileText;
  return Layers;
}

function getEntityColorClass(type) {
  if (type.startsWith("batch")) return "text-blue-400 bg-blue-400/5 border-blue-400/10";
  if (type.startsWith("student")) return "text-emerald-400 bg-emerald-400/5 border-emerald-400/10";
  if (type.startsWith("teacher")) return "text-amber-400 bg-amber-400/5 border-amber-400/10";
  if (type.startsWith("fee")) return "text-purple-400 bg-purple-400/5 border-purple-400/10";
  if (type.startsWith("test")) return "text-rose-400 bg-rose-400/5 border-rose-400/10";
  if (type === "attendance") return "text-cyan-400 bg-cyan-400/5 border-cyan-400/10";
  if (type === "material") return "text-indigo-400 bg-indigo-400/5 border-indigo-400/10";
  return "text-white/40 bg-white/5 border-white/10";
}

function getVerbColorClass(verb) {
  switch (verb) {
    case "Created":
    case "Approved":
      return "bg-emerald-500/10 text-emerald-400 border-emerald-500/10";
    case "Updated":
    case "Assigned":
    case "Bulk Configured":
      return "bg-blue-500/10 text-blue-400 border-blue-500/10";
    case "Deleted":
    case "Rejected":
    case "Removed":
      return "bg-red-500/10 text-red-400 border-red-500/10";
    default:
      return "bg-white/5 text-white/40 border-white/5";
  }
}

function prettyFieldName(field) {
  const mapping = {
    amount: "Amount",
    status: "Payment Status",
    phone: "Phone Number",
    email: "Email Address",
    name: "Full Name",
    parentName: "Parent's Name",
    parentPhone: "Parent's Phone",
    standard: "Standard / Grade",
    dueDate: "Due Date",
    subjectName: "Subject Name",
  };
  return mapping[field] || field;
}

export default function AuditPage() {
  const [page, setPage] = useState(1);
  const [entityType, setEntityType] = useState("");
  const [action, setAction] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selectedDiff, setSelectedDiff] = useState(null);

  useEffect(() => {
    setPage(1);
  }, [entityType, action, from, to]);

  const { data, isLoading, isFetching } = useAuditLogsQuery({
    page,
    limit: LIMIT,
    entityType: entityType || undefined,
    action: action || undefined,
    from: from ? new Date(from).toISOString() : undefined,
    to: to ? new Date(to).toISOString() : undefined,
  });

  const logs = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  const handleClearFilters = () => {
    setEntityType("");
    setAction("");
    setFrom("");
    setTo("");
    setPage(1);
  };

  const hasActiveFilters = entityType || action || from || to;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Audit Trail"
        description="Immutable administrative ledger recording structural updates, batch adjustments, and invoice receipts."
        actions={
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/5 bg-white/[0.01]">
            <Shield size={13} className="text-white/40" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Secure Audit Vault</span>
          </div>
        }
      />

      {/* Filters */}
      <FilterBar>
        <FilterBar.Select
          label="Entity Type"
          value={entityType}
          onChange={(e) => setEntityType(e.target.value)}
          options={[
            { value: "student", label: "Students" },
            { value: "teacher", label: "Teachers" },
            { value: "batch", label: "Batches" },
            { value: "batch.student", label: "Batch Assignments (Students)" },
            { value: "batch.teacher", label: "Batch Assignments (Teachers)" },
            { value: "batch.subject", label: "Batch Subjects" },
            { value: "test", label: "Tests" },
            { value: "test.marks", label: "Test Marks" },
            { value: "assignment", label: "Assignments" },
            { value: "assignment.completion", label: "Assignment Completions" },
            { value: "attendance", label: "Attendance Ledger" },
            { value: "fee", label: "Fees" },
            { value: "material", label: "Materials" },
          ]}
          placeholder="All Entities"
        />
        <FilterBar.Select
          label="Action Verb"
          value={action}
          onChange={(e) => setAction(e.target.value)}
          options={[
            { value: "student.create", label: "Create Student" },
            { value: "student.update", label: "Update Student" },
            { value: "student.approve", label: "Approve Student" },
            { value: "student.reject", label: "Reject Student" },
            { value: "student.delete", label: "Delete Student" },
            { value: "teacher.create", label: "Create Teacher" },
            { value: "batch.create", label: "Create Batch" },
            { value: "batch.update", label: "Update Batch" },
            { value: "batch.student.assign", label: "Assign Students" },
            { value: "batch.student.remove", label: "Remove Student" },
            { value: "batch.teacher.assign", label: "Assign Teachers" },
            { value: "batch.teacher.remove", label: "Remove Teacher" },
            { value: "batch.subject.assign", label: "Assign Subject" },
            { value: "batch.subject.remove", label: "Remove Subject" },
            { value: "test.create", label: "Create Test" },
            { value: "test.delete", label: "Delete Test" },
            { value: "test.marks.save", label: "Save Test Marks" },
            { value: "assignment.create", label: "Create Assignment" },
            { value: "assignment.delete", label: "Delete Assignment" },
            { value: "assignment.completions.save", label: "Save Completions" },
            { value: "attendance.save", label: "Mark Attendance" },
            { value: "fee.create", label: "Create Fee Record" },
            { value: "fee.update", label: "Update Fee" },
            { value: "fee.bulk_set", label: "Bulk Configure Fees" },
            { value: "material.upload", label: "Upload Material" },
            { value: "material.delete", label: "Delete Material" },
          ]}
          placeholder="All Actions"
        />
        <div className="flex flex-col gap-1.5 min-w-[120px] w-full sm:w-auto">
          <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest pl-1">From Date</span>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-sm text-white/80 focus:border-accent-400 focus:bg-white/[0.04] transition-all outline-none cursor-pointer"
          />
        </div>
        <div className="flex flex-col gap-1.5 min-w-[120px] w-full sm:w-auto">
          <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest pl-1">To Date</span>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-sm text-white/80 focus:border-accent-400 focus:bg-white/[0.04] transition-all outline-none cursor-pointer"
          />
        </div>
        {hasActiveFilters && (
          <FilterBar.Clear
            onClick={handleClearFilters}
            label="Reset Filters"
          />
        )}
      </FilterBar>

      {/* Results Header strip */}
      {!isLoading && total > 0 && (
        <div className="px-5 py-2.5 border border-white/5 bg-white/[0.01] rounded-xl flex items-center justify-between text-xs text-white/35 font-medium">
          <span className="flex items-center gap-2">
            <Sparkles size={12} className="text-white/40" />
            Showing {total} recorded event{total !== 1 ? "s" : ""}
          </span>
          {totalPages > 1 && (
            <span>
              Page {page} of {totalPages}
            </span>
          )}
        </div>
      )}

      {/* Timeline Stream View */}
      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton.Card key={i} height={80} />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <EmptyState
          icon={History}
          title="No events recorded"
          description={
            hasActiveFilters
              ? "No administrative logs match your current filter parameters."
              : "Your institute ledger is currently clean."
          }
          action={
            hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg text-sm font-semibold transition-colors cursor-pointer"
              >
                Clear Filters
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="relative border-l border-white/5 pl-6 ml-4 space-y-4">
            {logs.map((log) => {
              const labelText = getActionLabel(log.action);
              const IconComponent = getEntityIcon(log.entityType);
              const colorClass = getEntityColorClass(log.entityType);
              const verbClass = getVerbColorClass(labelText);

              return (
                <div key={log.id} className="relative group animate-fade-in">
                  {/* Timeline Node Icon Circle */}
                  <div
                    className={`absolute -left-[35px] top-1.5 w-6 h-6 rounded-full border flex items-center justify-center shadow-sm z-10 transition-colors bg-black ${colorClass}`}
                  >
                    <IconComponent size={10} strokeWidth={2} />
                  </div>

                  {/* Log Card Box */}
                  <div className="p-4 bg-black-2 border border-white/5 rounded-xl hover:border-white/10 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider border ${verbClass}`}>
                          {labelText}
                        </span>
                        <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest">
                          {log.entityType}
                        </span>
                        <div className="w-1 h-1 rounded-full bg-white/10" />
                        <span className="text-[11px] text-white/40 font-medium">
                          {new Date(log.createdAt).toLocaleString("en-IN", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <div className="text-sm text-white/80 font-medium leading-relaxed">
                        {formatAuditLog(log)}
                      </div>

                      <div className="flex items-center gap-3 pt-1 text-[11px] text-white/45">
                        <div className="flex items-center gap-1.5">
                          <User size={12} className="text-white/20" />
                          <span className="font-semibold">{log.actor?.email}</span>
                          <span className="text-[8px] font-extrabold px-1 py-0.5 bg-white/5 rounded border border-white/5 uppercase tracking-widest">
                            {log.actor?.role}
                          </span>
                        </div>
                        <div className="w-1 h-1 rounded-full bg-white/15" />
                        <div className="flex items-center gap-1 font-mono text-white/30 text-[10px]">
                          <Globe size={11} className="text-white/20" />
                          <span>{log.ip || "Local"}</span>
                        </div>
                      </div>
                    </div>

                    {log.diff && (
                      <button
                        onClick={() => setSelectedDiff(log)}
                        className="self-end sm:self-center h-8 px-3 flex items-center gap-1.5 text-[11px] font-bold text-white/50 hover:text-white border border-white/5 hover:bg-white/5 rounded-lg transition-all cursor-pointer whitespace-nowrap"
                      >
                        <Eye size={12} />
                        <span>Compare State</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3 border border-white/5 bg-black-2 rounded-xl">
              <button
                disabled={page <= 1 || isFetching}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white/50 hover:text-white hover:bg-white/5 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft size={14} />
                Previous
              </button>

              <div className="hidden sm:flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let p =
                    totalPages <= 5
                      ? i + 1
                      : page <= 3
                      ? i + 1
                      : page >= totalPages - 2
                      ? totalPages - 4 + i
                      : page - 2 + i;
                  return (
                    <button
                      key={p}
                      disabled={isFetching}
                      onClick={() => setPage(p)}
                      className={`w-7 h-7 text-xs rounded-lg font-semibold transition-colors cursor-pointer ${
                        p === page
                          ? "bg-white text-black font-bold"
                          : "text-white/50 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>

              <button
                disabled={page >= totalPages || isFetching}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white/50 hover:text-white hover:bg-white/5 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                Next
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* State diff Modal */}
      {selectedDiff && (
        <Modal
          open={true}
          onClose={() => setSelectedDiff(null)}
          title="Field Modifications Detail"
          size="md"
        >
          <div className="space-y-6">
            <div className="flex items-center justify-between text-xs text-white/45 bg-white/[0.02] border border-white/5 rounded-xl px-4 py-2.5">
              <div>
                <span className="font-semibold text-white/30 uppercase tracking-widest text-[9px] mr-1">Entity:</span>{" "}
                {selectedDiff.entityType} ({selectedDiff.entityId || "bulk"})
              </div>
              <div>
                <span className="font-semibold text-white/30 uppercase tracking-widest text-[9px] mr-1">Verb:</span>{" "}
                {selectedDiff.action}
              </div>
            </div>

            {/* Diffs display table */}
            <div className="space-y-3.5">
              <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest pl-1">Modified Fields</p>
              <div className="border border-white/5 rounded-xl overflow-hidden divide-y divide-white/5 bg-black-2 shadow-sm">
                <div className="grid grid-cols-12 gap-3 px-4 py-2.5 bg-white/[0.01] text-[10px] uppercase font-bold text-white/40 tracking-wider">
                  <div className="col-span-4">Field</div>
                  <div className="col-span-4">Previous Value</div>
                  <div className="col-span-4 pl-3">Updated Value</div>
                </div>

                {(() => {
                  const beforeObj = selectedDiff.diff?.before || {};
                  const afterObj = selectedDiff.diff?.after || {};
                  const allKeys = Array.from(new Set([...Object.keys(beforeObj), ...Object.keys(afterObj)]));

                  if (allKeys.length === 0) {
                    return (
                      <div className="p-5 text-center text-xs text-white/30 italic">
                        No simple properties modified (e.g. system state synchronization or custom action).
                      </div>
                    );
                  }

                  return allKeys.map((key) => {
                    const beforeVal = beforeObj[key];
                    const afterVal = afterObj[key];

                    return (
                      <div key={key} className="grid grid-cols-12 gap-3 px-4 py-3.5 text-xs items-center font-medium">
                        <div className="col-span-4 text-white/60 truncate" title={key}>
                          {prettyFieldName(key)}
                        </div>
                        <div className="col-span-4 font-mono text-red-400 bg-red-500/5 px-2 py-1 rounded border border-red-500/10 truncate max-w-full" title={String(beforeVal ?? "—")}>
                          {beforeVal !== undefined && beforeVal !== null ? String(beforeVal) : "—"}
                        </div>
                        <div className="col-span-4 font-mono text-accent-400 bg-accent-400/5 px-2 py-1 rounded border border-accent-400/10 truncate max-w-full flex items-center gap-1.5 pl-3" title={String(afterVal ?? "—")}>
                          <ArrowRight size={10} className="text-white/20 shrink-0" />
                          <span>{afterVal !== undefined && afterVal !== null ? String(afterVal) : "—"}</span>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
            
            <div className="flex justify-end pt-2 border-t border-white/5">
              <button
                onClick={() => setSelectedDiff(null)}
                className="w-32 h-10 rounded-lg bg-white text-black font-semibold hover:bg-white/90 active:scale-[0.98] transition-all text-xs cursor-pointer shadow"
              >
                Done
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
