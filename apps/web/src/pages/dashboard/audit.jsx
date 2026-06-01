import { useState, useEffect } from "react";
import { useAuditLogsQuery } from "@/hooks/useAudit";
import {
  History, Shield, Calendar, Globe, User, Eye, X,
  ChevronLeft, ChevronRight, Loader2, ArrowRight,
  Sparkles, FileText, CheckCircle2, AlertCircle
} from "lucide-react";

const LIMIT = 20;

// Format Action Verb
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

// Generate human-friendly log descriptions from metadata + actions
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
      return <span>Updated student registration &amp; details</span>;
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

// Get Badge colors based on entity types
function getEntityBadgeClass(type) {
  if (type.startsWith("batch")) return "bg-blue-500/10 text-blue-400 border-blue-500/20";
  if (type.startsWith("student")) return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
  if (type.startsWith("teacher")) return "bg-amber-500/10 text-amber-400 border-amber-500/20";
  if (type.startsWith("fee")) return "bg-purple-500/10 text-purple-400 border-purple-500/20";
  if (type.startsWith("test")) return "bg-rose-500/10 text-rose-400 border-rose-500/20";
  if (type === "attendance") return "bg-cyan-500/10 text-cyan-400 border-cyan-500/20";
  if (type === "material") return "bg-indigo-500/10 text-indigo-400 border-indigo-500/20";
  return "bg-white/10 text-white/50 border-white/10";
}

// Map ugly field names to pretty field names in diffs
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

  // Reset to page 1 when filters change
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
    <div className="space-y-6 animate-fade-in-up">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-white/5 pb-6 gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-white tracking-tight flex items-center gap-2.5">
            <History className="text-white/50" size={24} />
            Audit Trail
          </h1>
          <p className="text-sm text-white/35 mt-1.5 max-w-xl">
            Complete, immutable ledger of all modifications, updates, and actions performed within your institute.
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/8 bg-white/[0.02]">
          <Shield size={13} className="text-white/40" />
          <span className="text-[11px] font-medium uppercase tracking-wider text-white/40">Secure Owner Log</span>
        </div>
      </div>

      {/* ── Filters Bar ── */}
      <div className="bg-white/[0.02] border border-white/8 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {/* Entity Type Dropdown */}
          <div className="flex flex-col">
            <label className="text-[11px] font-medium uppercase tracking-wider text-white/30 mb-1.5">Entity Type</label>
            <select
              value={entityType}
              onChange={(e) => setEntityType(e.target.value)}
              className="px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white/80 focus:border-white/20 outline-none text-sm cursor-pointer transition-colors"
            >
              <option value="" className="bg-[#0f0f0f]">All Entities</option>
              <option value="student" className="bg-[#0f0f0f]">Students</option>
              <option value="teacher" className="bg-[#0f0f0f]">Teachers</option>
              <option value="batch" className="bg-[#0f0f0f]">Batches</option>
              <option value="batch.student" className="bg-[#0f0f0f]">Batch Assignments (Students)</option>
              <option value="batch.teacher" className="bg-[#0f0f0f]">Batch Assignments (Teachers)</option>
              <option value="batch.subject" className="bg-[#0f0f0f]">Batch Subjects</option>
              <option value="test" className="bg-[#0f0f0f]">Tests</option>
              <option value="test.marks" className="bg-[#0f0f0f]">Test Marks</option>
              <option value="assignment" className="bg-[#0f0f0f]">Assignments</option>
              <option value="assignment.completion" className="bg-[#0f0f0f]">Assignment Completions</option>
              <option value="attendance" className="bg-[#0f0f0f]">Attendance Ledger</option>
              <option value="fee" className="bg-[#0f0f0f]">Fees</option>
              <option value="material" className="bg-[#0f0f0f]">Materials</option>
            </select>
          </div>

          {/* Action Input Search */}
          <div className="flex flex-col">
            <label className="text-[11px] font-medium uppercase tracking-wider text-white/30 mb-1.5">Action Verb</label>
            <select
              value={action}
              onChange={(e) => setAction(e.target.value)}
              className="px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white/80 focus:border-white/20 outline-none text-sm cursor-pointer transition-colors"
            >
              <option value="" className="bg-[#0f0f0f]">All Actions</option>
              <option value="student.create" className="bg-[#0f0f0f]">Create Student</option>
              <option value="student.update" className="bg-[#0f0f0f]">Update Student</option>
              <option value="student.approve" className="bg-[#0f0f0f]">Approve Student</option>
              <option value="student.reject" className="bg-[#0f0f0f]">Reject Student</option>
              <option value="student.delete" className="bg-[#0f0f0f]">Delete Student</option>
              <option value="teacher.create" className="bg-[#0f0f0f]">Create Teacher</option>
              <option value="batch.create" className="bg-[#0f0f0f]">Create Batch</option>
              <option value="batch.update" className="bg-[#0f0f0f]">Update Batch</option>
              <option value="batch.student.assign" className="bg-[#0f0f0f]">Assign Students</option>
              <option value="batch.student.remove" className="bg-[#0f0f0f]">Remove Student</option>
              <option value="batch.teacher.assign" className="bg-[#0f0f0f]">Assign Teachers</option>
              <option value="batch.teacher.remove" className="bg-[#0f0f0f]">Remove Teacher</option>
              <option value="batch.subject.assign" className="bg-[#0f0f0f]">Assign Subject</option>
              <option value="batch.subject.remove" className="bg-[#0f0f0f]">Remove Subject</option>
              <option value="test.create" className="bg-[#0f0f0f]">Create Test</option>
              <option value="test.delete" className="bg-[#0f0f0f]">Delete Test</option>
              <option value="test.marks.save" className="bg-[#0f0f0f]">Save Test Marks</option>
              <option value="assignment.create" className="bg-[#0f0f0f]">Create Assignment</option>
              <option value="assignment.delete" className="bg-[#0f0f0f]">Delete Assignment</option>
              <option value="assignment.completions.save" className="bg-[#0f0f0f]">Save Completions</option>
              <option value="attendance.save" className="bg-[#0f0f0f]">Mark Attendance</option>
              <option value="fee.create" className="bg-[#0f0f0f]">Create Fee Record</option>
              <option value="fee.update" className="bg-[#0f0f0f]">Update Fee</option>
              <option value="fee.bulk_set" className="bg-[#0f0f0f]">Bulk Configure Fees</option>
              <option value="material.upload" className="bg-[#0f0f0f]">Upload Material</option>
              <option value="material.delete" className="bg-[#0f0f0f]">Delete Material</option>
            </select>
          </div>

          {/* Date range - From */}
          <div className="flex flex-col">
            <label className="text-[11px] font-medium uppercase tracking-wider text-white/30 mb-1.5">From Date</label>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="px-3 py-1.5 bg-white/[0.02] border border-white/8 rounded-lg text-white/80 focus:border-white/20 outline-none text-sm cursor-pointer transition-colors"
            />
          </div>

          {/* Date range - To */}
          <div className="flex flex-col">
            <label className="text-[11px] font-medium uppercase tracking-wider text-white/30 mb-1.5">To Date</label>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="px-3 py-1.5 bg-white/[0.02] border border-white/8 rounded-lg text-white/80 focus:border-white/20 outline-none text-sm cursor-pointer transition-colors"
            />
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex justify-end pt-2 border-t border-white/5">
            <button
              onClick={handleClearFilters}
              className="flex items-center gap-1.5 text-xs text-white/40 hover:text-white transition-colors py-1.5 px-3 rounded-lg border border-white/8 hover:bg-white/5"
            >
              <X size={12} />
              Reset All Filters
            </button>
          </div>
        )}
      </div>

      {/* ── Table Card ── */}
      <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden">
        {/* Count details strip */}
        {!isLoading && total > 0 && (
          <div className="px-5 py-3 border-b border-white/8 bg-white/[0.01] flex items-center justify-between">
            <span className="text-xs text-white/35 flex items-center gap-2">
              <Sparkles size={12} className="text-white/40" />
              Showing {total} recorded event{total !== 1 ? "s" : ""}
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
            <span className="text-sm font-medium text-white/40">Loading audit trail…</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 rounded-full border border-white/8 bg-white/[0.02] flex items-center justify-center mx-auto mb-4 text-white/20">
              <History size={20} />
            </div>
            {hasActiveFilters ? (
              <>
                <p className="text-white/35 text-sm">No logged actions match the selected filter parameters.</p>
                <button
                  onClick={handleClearFilters}
                  className="mt-3 text-xs text-white/50 hover:text-white hover:underline transition-colors"
                >
                  Reset all filters
                </button>
              </>
            ) : (
              <p className="text-white/35 text-sm">No actions recorded on the ledger yet.</p>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table view */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[850px]">
                <thead>
                  <tr className="border-b border-white/8 bg-white/[0.01]">
                    <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider w-48">Timestamp</th>
                    <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider w-40">Actor</th>
                    <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider w-36">Resource</th>
                    <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Action Description</th>
                    <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider w-32">IP Address</th>
                    <th className="px-5 py-3 w-16"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {logs.map((log) => {
                    const labelText = getActionLabel(log.action);
                    return (
                      <tr key={log.id} className="hover:bg-white/[0.015] transition-colors">
                        <td className="px-5 py-4 text-xs font-medium text-white/50 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Calendar size={12} className="text-white/25" />
                            {new Date(log.createdAt).toLocaleString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: true,
                            })}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-white/5 border border-white/8 flex items-center justify-center shrink-0">
                              <User size={10} className="text-white/40" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-white truncate max-w-[140px]" title={log.actor?.email}>
                                {log.actor?.email}
                              </p>
                              <span className="text-[9px] uppercase tracking-wider px-1 bg-white/10 text-white/50 border border-white/5 rounded mt-0.5 inline-block font-medium">
                                {log.actor?.role}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`px-2 py-0.5 border text-[10px] rounded-md font-semibold ${getEntityBadgeClass(log.entityType)}`}>
                            {log.entityType}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-sm font-normal text-white/80">
                          <div className="flex items-center gap-2">
                            <span className={`text-xs px-1.5 py-0.5 rounded font-medium border whitespace-nowrap ${
                              labelText === "Created" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                              labelText === "Updated" ? "bg-blue-500/10 text-blue-400 border-blue-500/20" :
                              labelText === "Deleted" ? "bg-rose-500/10 text-rose-400 border-rose-500/20" :
                              labelText === "Approved" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                              labelText === "Rejected" ? "bg-rose-500/10 text-rose-400 border-rose-500/20" :
                              "bg-white/5 text-white/50 border-white/10"
                            }`}>
                              {labelText}
                            </span>
                            <div className="truncate max-w-[400px]">
                              {formatAuditLog(log)}
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 font-mono text-xs text-white/30 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Globe size={11} className="text-white/20" />
                            {log.ip || "Local"}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right">
                          {log.diff && (
                            <button
                              onClick={() => setSelectedDiff(log)}
                              className="p-1.5 text-white/30 hover:text-white border border-white/8 hover:bg-white/5 rounded-lg transition-all"
                              title="View detail differences"
                            >
                              <Eye size={14} />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile / Card view */}
            <div className="md:hidden divide-y divide-white/5">
              {logs.map((log) => {
                const labelText = getActionLabel(log.action);
                return (
                  <div key={log.id} className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs text-white/40">
                        <Calendar size={11} />
                        {new Date(log.createdAt).toLocaleString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                      <span className={`px-2 py-0.5 border text-[9px] rounded-md font-semibold ${getEntityBadgeClass(log.entityType)}`}>
                        {log.entityType}
                      </span>
                    </div>

                    <div className="text-sm text-white/80">
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium border mr-1.5 ${
                        labelText === "Created" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                        labelText === "Updated" ? "bg-blue-500/10 text-blue-400 border-blue-500/20" :
                        labelText === "Deleted" ? "bg-rose-500/10 text-rose-400 border-rose-500/20" :
                        labelText === "Approved" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                        labelText === "Rejected" ? "bg-rose-500/10 text-rose-400 border-rose-500/20" :
                        "bg-white/5 text-white/50 border-white/10"
                      }`}>
                        {labelText}
                      </span>
                      {formatAuditLog(log)}
                    </div>

                    <div className="flex items-center justify-between pt-1 text-xs border-t border-white/[0.03]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <User size={10} className="text-white/20 shrink-0" />
                        <span className="text-white/50 truncate max-w-[150px]">{log.actor?.email}</span>
                        <span className="text-[8px] px-1 bg-white/10 text-white/40 rounded uppercase shrink-0 font-medium">
                          {log.actor?.role}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] font-mono text-white/25 flex items-center gap-1">
                          <Globe size={9} />
                          {log.ip || "Local"}
                        </span>
                        {log.diff && (
                          <button
                            onClick={() => setSelectedDiff(log)}
                            className="p-1 text-white/40 hover:text-white border border-white/8 rounded hover:bg-white/5"
                          >
                            <Eye size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3.5 border-t border-white/8 bg-white/[0.01]">
                <button
                  disabled={page <= 1 || isFetching}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white/50 hover:text-white hover:bg-white/5 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft size={14} />
                  Previous
                </button>

                <div className="hidden sm:flex items-center gap-1">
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
                        disabled={isFetching}
                        onClick={() => setPage(p)}
                        className={`w-7 h-7 text-xs rounded-lg font-medium transition-colors ${
                          p === page
                            ? "bg-white text-black font-semibold"
                            : "text-white/50 hover:bg-white/5 hover:text-white disabled:opacity-40"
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

      {/* ── Visual Changes Diff Modal ── */}
      {selectedDiff && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-[#0a0a0a] border border-white/8 rounded-2xl w-full sm:max-w-xl overflow-hidden animate-scale-in flex flex-col max-h-[85vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-white/8 flex items-center justify-between bg-white/[0.01]">
              <div className="space-y-0.5">
                <h3 className="text-base font-semibold text-white">Visual Audit Diff</h3>
                <p className="text-[11px] text-white/35">
                  Differences in database record states before and after the action.
                </p>
              </div>
              <button
                onClick={() => setSelectedDiff(null)}
                className="p-1.5 text-white/30 hover:text-white rounded-lg hover:bg-white/5 transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6">
              <div className="flex items-center justify-between text-xs text-white/40 bg-white/[0.02] border border-white/5 rounded-xl px-4 py-2.5">
                <div>
                  <span className="font-medium text-white/60">Entity:</span> {selectedDiff.entityType} ({selectedDiff.entityId || "bulk"})
                </div>
                <div>
                  <span className="font-medium text-white/60">Verb:</span> {selectedDiff.action}
                </div>
              </div>

              {/* Diff values table */}
              <div className="space-y-4">
                <p className="text-[10px] font-semibold text-white/30 uppercase tracking-widest">Field Modifications</p>
                <div className="border border-white/5 rounded-xl overflow-hidden divide-y divide-white/5">
                  <div className="grid grid-cols-12 gap-3 px-4 py-2 bg-white/[0.01] text-[10px] uppercase font-semibold text-white/40">
                    <div className="col-span-4">Field</div>
                    <div className="col-span-4">Before</div>
                    <div className="col-span-4 pl-3">After</div>
                  </div>

                  {(() => {
                    const beforeObj = selectedDiff.diff?.before || {};
                    const afterObj = selectedDiff.diff?.after || {};
                    const allKeys = Array.from(new Set([...Object.keys(beforeObj), ...Object.keys(afterObj)]));

                    if (allKeys.length === 0) {
                      return (
                        <div className="p-4 text-center text-xs text-white/30 italic">
                          No simple properties modified (e.g. system state synchronization or custom action).
                        </div>
                      );
                    }

                    return allKeys.map((key) => {
                      const beforeVal = beforeObj[key];
                      const afterVal = afterObj[key];

                      return (
                        <div key={key} className="grid grid-cols-12 gap-3 px-4 py-3 text-xs items-center">
                          <div className="col-span-4 font-medium text-white/60 truncate" title={key}>
                            {prettyFieldName(key)}
                          </div>
                          <div className="col-span-4 font-mono text-rose-400 bg-rose-500/5 px-2 py-1 rounded border border-rose-500/10 truncate max-w-full" title={String(beforeVal ?? "—")}>
                            {beforeVal !== undefined && beforeVal !== null ? String(beforeVal) : "—"}
                          </div>
                          <div className="col-span-4 font-mono text-emerald-400 bg-emerald-500/5 px-2 py-1 rounded border border-emerald-500/10 truncate max-w-full flex items-center gap-1.5 pl-3" title={String(afterVal ?? "—")}>
                            <ArrowRight size={10} className="text-white/20" />
                            {afterVal !== undefined && afterVal !== null ? String(afterVal) : "—"}
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-white/[0.01] border-t border-white/8 flex justify-end">
              <button
                onClick={() => setSelectedDiff(null)}
                className="px-4 py-2 rounded-lg bg-white text-black font-medium text-xs hover:bg-white/90 transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
