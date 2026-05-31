import { useState, useEffect } from "react";
import {
  IndianRupee, Search, X, ChevronDown, CheckCircle2,
  AlertCircle, Clock, Settings2, Loader2, Filter, ChevronLeft, ChevronRight
} from "lucide-react";
import { useBatchesQuery } from "@/hooks/useBatches";
import { useFeesQuery, useSetBulkFeeMutation, useUpdateFeeMutation, useCreateFeeMutation } from "@/hooks/useFees";

const PAGE_SIZE = 20;

// ── Helpers ────────────────────────────────────────────────
function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function currentYear() {
  const now = new Date();
  return `${now.getFullYear()}-${now.getFullYear() + 1}`;
}

function formatPeriod(p, type) {
  if (!p) return "";
  if (type === "yearly") return `Academic Year ${p}`;
  const [y, mo] = p.split("-");
  if (!mo) return p; // Fallback if it's unexpected
  return new Date(+y, +mo - 1, 1).toLocaleString("en-US", { month: "long", year: "numeric" });
}

function formatAmount(n) {
  if (n == null) return "—";
  return `₹${Number(n).toLocaleString("en-IN")}`;
}

const STATUS_META = {
  paid:    { label: "Paid",    color: "#22c55e", bg: "rgba(34,197,94,0.1)",   icon: CheckCircle2 },
  partial: { label: "Partial", color: "#f59e0b", bg: "rgba(245,158,11,0.1)",  icon: Clock },
  unpaid:  { label: "Unpaid",  color: "#ef4444", bg: "rgba(239,68,68,0.1)",   icon: AlertCircle },
};

function StatusBadge({ status }) {
  const m = STATUS_META[status] || STATUS_META.unpaid;
  const Icon = m.icon;
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold"
      style={{ color: m.color, background: m.bg }}
    >
      <Icon size={10} />
      {m.label}
    </span>
  );
}

// ── Set Fee Modal ─────────────────────────────────────────
function SetFeeModal({ batchId, feePeriod, periodType, baseFee, onClose }) {
  const { mutate: setBulk, isPending } = useSetBulkFeeMutation();
  const [amount, setAmount] = useState(baseFee ? String(baseFee) : "");
  const [dueDate, setDueDate] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    setBulk({ batchId, feePeriod, amount: Number(amount), dueDate: dueDate || undefined }, {
      onSuccess: onClose,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50">
      <div className="bg-surface-elevated border border-border rounded-t-[20px] sm:rounded-[var(--radius-lg)] w-full sm:max-w-md p-5 sm:p-6 animate-scale-in">
        <h2 className="text-lg font-semibold text-text-primary mb-1">
          Set {periodType === "yearly" ? "Yearly" : "Monthly"} Fee
        </h2>
        <p className="text-sm text-text-muted mb-4">
          Applies to all students in this batch for <strong>{formatPeriod(feePeriod, periodType)}</strong>
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Fee Amount (₹)</label>
            <input
              type="number" min="1" required value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 5000"
              className="w-full px-4 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-text-primary outline-none focus:border-accent-400 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Due Date (optional)</label>
            <input
              type="date" value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-4 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-text-primary outline-none focus:border-accent-400 text-sm"
            />
          </div>
          <div className="flex gap-3 pt-2 border-t border-border">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 rounded-[var(--radius-md)] border border-border text-text-secondary hover:bg-surface-hover transition-colors text-sm">
              Cancel
            </button>
            <button type="submit" disabled={isPending}
              className="flex-1 py-2.5 rounded-[var(--radius-md)] bg-accent-500 text-white font-medium hover:bg-accent-600 transition-colors disabled:opacity-50 text-sm">
              {isPending ? "Setting..." : "Set Fee"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Edit Fee Row Modal ─────────────────────────────────────
function EditFeeModal({ row, batchId, feePeriod, periodType, onClose }) {
  const { mutate: updateFee, isPending: isUpdating } = useUpdateFeeMutation();
  const { mutate: createFee, isPending: isCreating } = useCreateFeeMutation();

  const isNew = !row.feeId;
  const [amount,     setAmount]     = useState(String(row.amount ?? ""));
  const [paidAmount, setPaidAmount] = useState(String(row.paidAmount ?? 0));
  const [status,     setStatus]     = useState(row.status ?? "unpaid");
  const [notes,      setNotes]      = useState(row.notes ?? "");
  const [dueDate,    setDueDate]    = useState(row.dueDate ?? "");

  const isPending = isUpdating || isCreating;

  const handleSubmit = (e) => {
    e.preventDefault();
    const paid = Number(paidAmount);
    const total = Number(amount);
    const derivedStatus = status || (paid === 0 ? "unpaid" : paid >= total ? "paid" : "partial");

    if (isNew) {
      createFee({
        batchId, studentId: row.studentId, feePeriod,
        amount: total, paidAmount: paid, status: derivedStatus,
        dueDate: dueDate || undefined, notes: notes || undefined,
      }, { onSuccess: onClose });
    } else {
      updateFee({
        feeId: row.feeId,
        paidAmount: paid,
        status: derivedStatus,
        notes: notes || undefined,
      }, { onSuccess: onClose });
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50">
      <div className="bg-surface-elevated border border-border rounded-t-[20px] sm:rounded-[var(--radius-lg)] w-full sm:max-w-md p-5 sm:p-6 animate-scale-in max-h-[90vh] overflow-y-auto">
        <h2 className="text-lg font-semibold text-text-primary mb-0.5">Update Fee</h2>
        <p className="text-sm text-text-muted mb-4">{row.name} · {formatPeriod(feePeriod, periodType)}</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          {isNew && (
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Total Amount (₹)</label>
              <input type="number" min="1" required value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-4 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-text-primary outline-none focus:border-accent-400 text-sm" />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">
              Amount Paid (₹){row.amount ? ` — of ${formatAmount(isNew ? Number(amount) : row.amount)}` : ""}
            </label>
            <input type="number" min="0" max={isNew ? amount : row.amount} value={paidAmount}
              onChange={(e) => {
                const v = Number(e.target.value);
                const max = isNew ? Number(amount) : row.amount;
                setPaidAmount(String(v));
                setStatus(v === 0 ? "unpaid" : v >= max ? "paid" : "partial");
              }}
              className="w-full px-4 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-text-primary outline-none focus:border-accent-400 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}
              className="w-full px-4 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-text-primary outline-none focus:border-accent-400 text-sm">
              <option value="unpaid">Unpaid</option>
              <option value="partial">Partial</option>
              <option value="paid">Paid</option>
            </select>
          </div>
          {isNew && (
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Due Date (optional)</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-4 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-text-primary outline-none focus:border-accent-400 text-sm" />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Notes (optional)</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2}
              className="w-full px-4 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-text-primary outline-none focus:border-accent-400 text-sm resize-none" />
          </div>
          <div className="flex gap-3 pt-2 border-t border-border">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 rounded-[var(--radius-md)] border border-border text-text-secondary hover:bg-surface-hover transition-colors text-sm">
              Cancel
            </button>
            <button type="submit" disabled={isPending}
              className="flex-1 py-2.5 rounded-[var(--radius-md)] bg-accent-500 text-white font-medium hover:bg-accent-600 transition-colors disabled:opacity-50 text-sm">
              {isPending ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────
export default function FeesPage() {
  const { data: batches = [], isLoading: batchLoading } = useBatchesQuery();

  const [selectedBatch, setSelectedBatch] = useState("");
  const [feePeriod,     setFeePeriod]     = useState(currentMonth());
  const [search,        setSearch]        = useState("");
  const [statusFilter,  setStatusFilter]  = useState("");
  const [page,          setPage]          = useState(1);
  const [showSetFee,    setShowSetFee]    = useState(false);
  const [editingRow,    setEditingRow]    = useState(null);

  // Auto-select first batch
  useEffect(() => {
    if (batches.length > 0 && !selectedBatch) {
      const firstBatch = batches[0];
      setSelectedBatch(firstBatch.id);
      const type = firstBatch.feeType === "yearly" ? "yearly" : "monthly";
      setFeePeriod(type === "yearly" ? currentYear() : currentMonth());
    }
  }, [batches, selectedBatch]);

  // Reset page when fee period changes
  useEffect(() => {
    setPage(1);
  }, [feePeriod]);

  const { data, isLoading, isFetching } = useFeesQuery({
    batchId: selectedBatch,
    feePeriod,
    search,
    status: statusFilter,
    page,
    limit: PAGE_SIZE,
  });

  const feeRows  = data?.fees    ?? [];
  const summary  = data?.summary ?? { total: 0, paid: 0, partial: 0, unpaid: 0 };
  const pagination = data?.pagination ?? { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 };
  const batchObj = batches.find((b) => b.id === selectedBatch);
  const periodType = batchObj?.feeType === "yearly" ? "yearly" : "monthly";

  // Derive the currently set fee amount for this period (if any)
  const currentFeeAmount = feeRows.find(r => r.amount != null)?.amount;

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleStatusChange = (e) => {
    setStatusFilter(e.target.value);
    setPage(1);
  };

  // Generate options for period select
  const periodOptions = periodType === "yearly"
    ? [{ value: currentYear(), label: formatPeriod(currentYear(), "yearly") }]
    : Array.from({ length: 12 }, (_, i) => {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        return { value: val, label: formatPeriod(val, "monthly") };
      });

  return (
    <div>
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4 sm:mb-6">
        <h1 className="text-xl sm:text-2xl font-semibold text-text-primary">Fee Tracking</h1>
        
        <div className="flex items-center gap-3 w-full sm:w-auto">
          {batchObj && (
            <div className="flex items-center gap-2">
              <div className="bg-surface-elevated px-3 py-2 rounded-[var(--radius-md)] border border-border text-sm text-text-secondary">
                Type: <span className="font-medium text-text-primary capitalize">{periodType}</span>
              </div>
              {currentFeeAmount != null && (
                <div className="bg-surface-elevated px-3 py-2 rounded-[var(--radius-md)] border border-border text-sm text-text-secondary">
                  Set Fee: <span className="font-medium text-text-primary">{formatAmount(currentFeeAmount)}</span>
                </div>
              )}
            </div>
          )}

          {selectedBatch && (
            <button
              id="set-fee-btn"
              onClick={() => setShowSetFee(true)}
              className="flex-1 sm:flex-none flex justify-center items-center gap-2 px-3 sm:px-4 py-2 bg-accent-500 hover:bg-accent-600 text-white rounded-[var(--radius-md)] text-sm font-medium transition-colors"
            >
              <IndianRupee size={16} />
              <span className="hidden sm:inline">Set {periodType === "yearly" ? "Yearly" : "Monthly"} Fee</span>
              <span className="sm:hidden">Set Fee</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Filters Row ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        {/* Batch select */}
        <div className="relative">
          <select
            id="fee-batch-select"
            value={selectedBatch}
            onChange={(e) => {
              const newBatchId = e.target.value;
              setSelectedBatch(newBatchId);
              if (newBatchId) {
                const b = batches.find(x => x.id === newBatchId);
                const type = b?.feeType === "yearly" ? "yearly" : "monthly";
                setFeePeriod(type === "yearly" ? currentYear() : currentMonth());
              }
              setPage(1);
            }}
            className="w-full pl-4 pr-8 py-2.5 bg-surface-elevated border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400 transition-colors appearance-none cursor-pointer"
          >
            <option value="">Select Batch…</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
        </div>

        {/* Period select */}
        <div className="relative">
          <select
            id="fee-period-select"
            value={feePeriod}
            onChange={(e) => setFeePeriod(e.target.value)}
            className="w-full pl-4 pr-8 py-2.5 bg-surface-elevated border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400 transition-colors appearance-none cursor-pointer"
          >
            {periodOptions.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
        </div>

        {/* Status filter */}
        <div className="relative">
          <select
            id="fee-status-filter"
            value={statusFilter}
            onChange={handleStatusChange}
            className="w-full pl-4 pr-8 py-2.5 bg-surface-elevated border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400 transition-colors appearance-none cursor-pointer"
          >
            <option value="">All Status</option>
            <option value="paid">Paid</option>
            <option value="partial">Partial</option>
            <option value="unpaid">Unpaid</option>
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
        </div>
      </div>

      {/* ── Search ── */}
      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
        <input
          id="fee-search"
          type="text"
          placeholder="Search student by name or email…"
          value={search}
          onChange={handleSearchChange}
          className="w-full pl-9 pr-9 py-2.5 bg-surface-elevated border border-border rounded-[var(--radius-md)] text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-accent-400 transition-colors"
        />
        {isFetching && !isLoading && (
          <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-accent-400 animate-spin" />
        )}
        {search && !isFetching && (
          <button onClick={() => { setSearch(""); setPage(1); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors">
            <X size={14} />
          </button>
        )}
      </div>

      {/* ── Summary Cards ── */}
      {!isLoading && selectedBatch && summary.total > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          {[
            { label: "Total Students", value: summary.total, color: "#818cf8" },
            { label: "Paid",    value: summary.paid,    color: "#22c55e" },
            { label: "Partial", value: summary.partial, color: "#f59e0b" },
            { label: "Unpaid",  value: summary.unpaid,  color: "#ef4444" },
          ].map((s) => (
            <div key={s.label}
              className="flex flex-col gap-1 p-3 rounded-xl border"
              style={{ background: `${s.color}08`, borderColor: `${s.color}20` }}
            >
              <span className="text-xs text-text-muted">{s.label}</span>
              <span className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</span>
            </div>
          ))}
        </div>
      )}

      {/* ── Table ── */}
      <div className="bg-surface-elevated border border-border rounded-[var(--radius-lg)] overflow-hidden">
        {!selectedBatch ? (
          <div className="p-10 text-center text-text-muted">Select a batch to view fees</div>
        ) : isLoading ? (
          <div className="flex flex-col items-center justify-center py-32 w-full gap-3 text-white/30">
            <Loader2 className="h-10 w-10 animate-spin text-white/60" />
            <span className="text-sm font-medium text-white/40">Loading fees...</span>
          </div>
        ) : feeRows.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-text-muted">
              {search || statusFilter ? "No students match your filters." : "No students in this batch."}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop */}
            <table className="w-full text-left border-collapse hidden sm:table">
              <thead>
                <tr className="border-b border-border bg-surface">
                  <th className="px-5 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider">Student</th>
                  <th className="px-5 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider">Amount</th>
                  <th className="px-5 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider">Paid</th>
                  <th className="px-5 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider">Due Date</th>
                  <th className="px-5 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider">Status</th>
                  <th className="px-5 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider">Notes</th>
                  <th className="px-5 py-3 w-10"></th>
                </tr>
              </thead>
              <tbody>
                {feeRows.map((row) => (
                  <tr key={row.studentId} className="border-b border-border last:border-0 hover:bg-surface-hover transition-colors group">
                    <td className="px-5 py-3.5 text-sm">
                      <div className="font-medium text-text-primary">{row.name}</div>
                      <div className="text-xs text-text-muted">{row.email}</div>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-text-secondary font-medium">
                      {formatAmount(row.amount)}
                    </td>
                    <td className="px-5 py-3.5 text-sm">
                      {row.amount != null ? (
                        <div>
                          <div className="text-text-primary font-medium">{formatAmount(row.paidAmount)}</div>
                          {/* Mini progress bar */}
                          <div className="h-1 w-16 bg-white/5 rounded-full mt-1 overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.min(100, (row.paidAmount / row.amount) * 100)}%`,
                                background: STATUS_META[row.status]?.color ?? "#818cf8",
                              }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-text-muted text-xs italic">Not set</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-sm text-text-secondary">
                      {row.dueDate || <span className="text-text-muted text-xs italic">—</span>}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-text-muted max-w-[120px] truncate">
                      {row.notes || "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        id={`edit-fee-${row.studentId}`}
                        onClick={() => setEditingRow(row)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-text-muted hover:text-accent-400 hover:bg-accent-400/10 transition-all"
                        title="Edit fee"
                      >
                        <Settings2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile cards */}
            <div className="sm:hidden divide-y divide-border">
              {feeRows.map((row) => (
                <div
                  key={row.studentId}
                  className="p-4 flex items-start justify-between gap-3"
                  onClick={() => setEditingRow(row)}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <p className="text-sm font-medium text-text-primary truncate">{row.name}</p>
                      <StatusBadge status={row.status} />
                    </div>
                    <p className="text-xs text-text-muted mb-2">{row.email}</p>
                    <div className="flex items-center gap-3 text-xs text-text-secondary">
                      <span>Fee: <strong>{formatAmount(row.amount)}</strong></span>
                      <span>Paid: <strong>{formatAmount(row.paidAmount)}</strong></span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-t border-border bg-surface/30">
            <span className="text-xs text-text-muted">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} students)
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={pagination.page === 1 || isFetching}
                className="p-1.5 rounded-md border border-border text-text-muted hover:text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={pagination.page === pagination.totalPages || isFetching}
                className="p-1.5 rounded-md border border-border text-text-muted hover:text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Modals ── */}
      {showSetFee && (
        <SetFeeModal
          batchId={selectedBatch}
          feePeriod={feePeriod}
          periodType={periodType}
          baseFee={currentFeeAmount || batchObj?.baseFee}
          onClose={() => setShowSetFee(false)}
        />
      )}
      {editingRow && (
        <EditFeeModal
          row={editingRow}
          batchId={selectedBatch}
          feePeriod={feePeriod}
          periodType={periodType}
          onClose={() => setEditingRow(null)}
        />
      )}
    </div>
  );
}
