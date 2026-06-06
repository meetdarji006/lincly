import React, { useState, useEffect } from "react";
import {
  IndianRupee, CheckCircle2, AlertCircle, Clock, Settings2, Loader2, X, ChevronLeft, ChevronRight, Users
} from "lucide-react";
import { useBatchesQuery } from "@/hooks/useBatches";
import { useFeesQuery, useSetBulkFeeMutation, useUpdateFeeMutation, useCreateFeeMutation } from "@/hooks/useFees";
import { PageHeader, FilterBar, DataTable, StatCard, Modal, EmptyState } from "@lincly/ui-kit";

const PAGE_SIZE = 20;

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
  if (!mo) return p;
  return new Date(+y, +mo - 1, 1).toLocaleString("en-US", { month: "long", year: "numeric" });
}

function formatAmount(n) {
  if (n == null) return "—";
  return `₹${Number(n).toLocaleString("en-IN")}`;
}

const STATUS_META = {
  paid:    { label: "Paid",    color: "#3ecf8e", bg: "rgba(62,207,142,0.1)",   icon: CheckCircle2 },
  partial: { label: "Partial", color: "#f59e0b", bg: "rgba(245,158,11,0.1)",  icon: Clock },
  unpaid:  { label: "Unpaid",  color: "#ef4444", bg: "rgba(239,68,68,0.1)",   icon: AlertCircle },
};

function StatusBadge({ status }) {
  const m = STATUS_META[status] || STATUS_META.unpaid;
  const Icon = m.icon;
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
      style={{ color: m.color, background: m.bg, borderColor: `${m.color}15` }}
    >
      <Icon size={11} />
      {m.label}
    </span>
  );
}

// Set Fee Modal Component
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
    <Modal open={true} onClose={onClose} title={`Set ${periodType === "yearly" ? "Yearly" : "Monthly"} Fee`} size="sm">
      <p className="text-xs text-white/40 mb-5 leading-relaxed font-medium">
        Applies to all students in this batch for <strong className="text-white/60">{formatPeriod(feePeriod, periodType)}</strong>
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">Fee Amount (₹)</label>
          <input
            type="number" min="1" required value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 5000"
            className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-white outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm placeholder:text-white/20"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">Due Date (optional)</label>
          <input
            type="date" value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-white outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm cursor-pointer select-dark [&>option]:bg-black-2 [&>option]:text-white"
          />
        </div>
        <div className="flex gap-3 pt-4 border-t border-white/5">
          <button type="button" onClick={onClose}
            className="flex-1 h-10 rounded-lg border border-white/5 text-white/50 hover:text-white hover:bg-white/5 transition-all text-xs font-semibold cursor-pointer">
            Cancel
          </button>
          <button type="submit" disabled={isPending}
            className="flex-1 h-10 rounded-lg bg-white text-black font-semibold hover:bg-white/90 active:scale-[0.98] transition-all disabled:opacity-50 text-xs cursor-pointer">
            {isPending ? "Setting..." : "Set Fee"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// Edit Fee Modal Component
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
    <Modal open={true} onClose={onClose} title="Update Fee" size="sm">
      <p className="text-xs text-white/40 mb-5 leading-relaxed font-medium">
        {row.name} · {formatPeriod(feePeriod, periodType)}
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        {isNew && (
          <div>
            <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">Total Amount (₹)</label>
            <input type="number" min="1" required value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-white outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm placeholder:text-white/20" />
          </div>
        )}
        <div>
          <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">
            Amount Paid (₹){row.amount ? ` — of ${formatAmount(isNew ? Number(amount) : row.amount)}` : ""}
          </label>
          <input type="number" min="0" max={isNew ? amount : row.amount} value={paidAmount}
            onChange={(e) => {
              const v = Number(e.target.value);
              const max = isNew ? Number(amount) : row.amount;
              setPaidAmount(String(v));
              setStatus(v === 0 ? "unpaid" : v >= max ? "paid" : "partial");
            }}
            className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-white outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm placeholder:text-white/20" />
        </div>
        <div>
          <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}
            className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-white/80 outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm cursor-pointer select-dark [&>option]:bg-black-2 [&>option]:text-white">
            <option value="unpaid">Unpaid</option>
            <option value="partial">Partial</option>
            <option value="paid">Paid</option>
          </select>
        </div>
        {isNew && (
          <div>
            <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">Due Date (optional)</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
              className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-white outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm cursor-pointer select-dark [&>option]:bg-black-2 [&>option]:text-white" />
          </div>
        )}
        <div>
          <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">Notes (optional)</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2}
            className="w-full p-3 bg-white/[0.02] border border-white/5 rounded-lg text-white outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm resize-none placeholder:text-white/20" />
        </div>
        <div className="flex gap-3 pt-4 border-t border-white/5">
          <button type="button" onClick={onClose}
            className="flex-1 h-10 rounded-lg border border-white/5 text-white/50 hover:text-white hover:bg-white/5 transition-all text-xs font-semibold cursor-pointer">
            Cancel
          </button>
          <button type="submit" disabled={isPending}
            className="flex-1 h-10 rounded-lg bg-white text-black font-semibold hover:bg-white/90 active:scale-[0.98] transition-all disabled:opacity-50 text-xs cursor-pointer">
            {isPending ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function FeesPage() {
  const { data: batches = [] } = useBatchesQuery();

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

  const hasActiveFilters = search || statusFilter;
  const handleClearFilters = () => {
    setSearch("");
    setStatusFilter("");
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

  const columns = [
    {
      header: "Student",
      key: "name",
      render: (row) => (
        <div>
          <div className="font-semibold text-white">{row.name}</div>
          <div className="text-xs text-white/35 font-medium mt-0.5">{row.email}</div>
        </div>
      ),
    },
    {
      header: "Amount",
      key: "amount",
      render: (row) => <span className="font-semibold text-white/80">{formatAmount(row.amount)}</span>,
    },
    {
      header: "Paid",
      key: "paidAmount",
      render: (row) => (
        row.amount != null ? (
          <div>
            <div className="text-white font-semibold">{formatAmount(row.paidAmount)}</div>
            {/* Mini progress bar */}
            <div className="h-1 w-16 bg-white/5 rounded-full mt-1.5 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, (row.paidAmount / row.amount) * 100)}%`,
                  background: STATUS_META[row.status]?.color ?? "#818cf8",
                }}
              />
            </div>
          </div>
        ) : (
          <span className="text-white/20 text-xs italic">Not set</span>
        )
      ),
    },
    {
      header: "Due Date",
      key: "dueDate",
      render: (row) => <span className="text-white/50 text-sm font-medium">{row.dueDate || <span className="text-white/20 italic">—</span>}</span>,
    },
    {
      header: "Status",
      key: "status",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: "Notes",
      key: "notes",
      render: (row) => <span className="text-xs text-white/40 max-w-[120px] truncate block">{row.notes || "—"}</span>,
    },
    {
      header: "",
      key: "actions",
      width: "50px",
      hideOnMobile: true,
      render: (row) => (
        <button
          onClick={() => setEditingRow(row)}
          className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-white/30 hover:text-accent-400 hover:bg-accent-400/10 transition-all cursor-pointer"
          title="Edit fee"
        >
          <Settings2 size={14} />
        </button>
      ),
    },
  ];

  const renderFeeMobileCard = (row, rowIndex, onClick) => (
    <div
      key={row.studentId}
      onClick={onClick}
      className="p-5 bg-black-2 border border-white/5 rounded-xl space-y-3 shadow-sm hover:border-white/10 active:bg-white/[0.02] transition-all relative cursor-pointer pr-10"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-white truncate">{row.name}</p>
          <p className="text-xs text-white/35 mt-0.5 truncate">{row.email}</p>
        </div>
        <StatusBadge status={row.status} />
      </div>

      <div className="grid grid-cols-2 gap-y-3 gap-x-2 pt-3 border-t border-white/5">
        <div>
          <span className="text-[10px] font-bold text-white/30 uppercase tracking-wider block mb-0.5">
            Fee Amount
          </span>
          <span className="text-xs text-white/70 font-semibold">{formatAmount(row.amount)}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-white/30 uppercase tracking-wider block mb-0.5">
            Paid Amount
          </span>
          <span className="text-xs text-white/70 font-semibold">{formatAmount(row.paidAmount)}</span>
        </div>
        {row.dueDate && (
          <div className="col-span-2">
            <span className="text-[10px] font-bold text-white/30 uppercase tracking-wider block mb-0.5">
              Due Date
            </span>
            <span className="text-xs text-white/50">{row.dueDate}</span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <PageHeader
        title="Fee Tracking"
        description="Monitor invoice payments, bulk assign base fee targets, and document receipts."
        actions={
          selectedBatch && (
            <button
              onClick={() => setShowSetFee(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-white/90 text-black rounded-lg text-sm font-bold transition-all cursor-pointer active:scale-[0.98]"
            >
              <IndianRupee size={14} />
              <span className="hidden sm:inline">Set {periodType === "yearly" ? "Yearly" : "Monthly"} Fee</span>
              <span className="sm:hidden">Set Fee</span>
            </button>
          )
        }
      />

      {/* Meta indicators banner */}
      {batchObj && (
        <div className="flex flex-wrap items-center gap-3 p-3 bg-white/[0.01] border border-white/5 rounded-xl mb-6 text-xs text-white/40 font-medium">
          <div>
            Type: <span className="font-semibold text-white/70 capitalize">{periodType}</span>
          </div>
          <div className="w-1 h-1 rounded-full bg-white/20" />
          <div>
            Set Fee: <span className="font-semibold text-white/70">{formatAmount(currentFeeAmount)}</span>
          </div>
        </div>
      )}

      {/* Filters bar */}
      <FilterBar className="mb-4">
        <FilterBar.Select
          label="Select Batch"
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
          options={batches.map((b) => ({ value: b.id, label: b.name }))}
          placeholder="Select Batch…"
        />
        <FilterBar.Select
          label="Billing Period"
          value={feePeriod}
          onChange={(e) => setFeePeriod(e.target.value)}
          options={periodOptions}
          placeholder=""
        />
        <FilterBar.Select
          label="Fee Status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          options={[
            { value: "paid", label: "Paid" },
            { value: "partial", label: "Partial" },
            { value: "unpaid", label: "Unpaid" },
          ]}
          placeholder="All Status"
        />
        <FilterBar.Search
          label="Search Students"
          placeholder="Search by student name or email…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        {isFetching && !isLoading && (
          <div className="flex items-center pb-2.5 pl-2">
            <Loader2 size={16} className="text-accent-400 animate-spin" />
          </div>
        )}
        {hasActiveFilters && (
          <FilterBar.Clear
            onClick={handleClearFilters}
            label="Clear Filters"
          />
        )}
      </FilterBar>

      {/* Stat indicators */}
      {!isLoading && selectedBatch && summary.total > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total Students", value: summary.total, icon: Users, color: "text-blue-400", bg: "bg-blue-400/10", border: "border-blue-400/20" },
            { label: "Paid", value: summary.paid, icon: CheckCircle2, color: "text-emerald-400", bg: "bg-emerald-400/10", border: "border-emerald-400/20" },
            { label: "Partial", value: summary.partial, icon: Clock, color: "text-amber-400", bg: "bg-amber-400/10", border: "border-amber-400/20" },
            { label: "Unpaid", value: summary.unpaid, icon: AlertCircle, color: "text-rose-400", bg: "bg-rose-400/10", border: "border-rose-400/20" },
          ].map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <div key={idx} className="p-4 rounded-2xl bg-[#0a0a0a] border border-white/5 relative overflow-hidden group shadow-[0_2px_10px_rgba(0,0,0,0.2)] hover:border-white/10 transition-colors">
                <div className={`absolute top-0 right-0 w-24 h-24 ${stat.bg} blur-[40px] -mr-8 -mt-8 rounded-full opacity-40 group-hover:opacity-80 transition-opacity duration-500`} />
                <div className="flex items-center gap-3.5 relative z-10">
                  <div className={`w-10 h-10 rounded-xl ${stat.bg} ${stat.border} border flex items-center justify-center shrink-0 shadow-inner`}>
                    <Icon size={18} strokeWidth={2.5} className={stat.color} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-white/35 tracking-widest uppercase mb-0.5">{stat.label}</p>
                    <p className="text-2xl font-bold text-white/90 leading-none">{stat.value}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Main Table view */}
      <div className="space-y-4">
        {!selectedBatch ? (
          <div className="py-16 text-center text-white/35 bg-black-2 border border-white/5 rounded-xl text-sm font-medium">
            Select a batch to track student fees
          </div>
        ) : (
          <>
            <DataTable
              columns={columns}
              data={feeRows}
              isLoading={isLoading}
              onRowClick={(row) => setEditingRow(row)}
              renderMobileCard={renderFeeMobileCard}
              emptyState={
                <EmptyState
                  icon={IndianRupee}
                  title="No fees recorded"
                  description={
                    search || statusFilter
                      ? "No students match your active filters."
                      : "No students in this batch or fee targets not set."
                  }
                />
              }
            />

            {/* Pagination */}
            {!isLoading && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border border-white/5 bg-black-2 rounded-xl">
                <span className="text-xs text-white/35 font-medium">
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} students)
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={pagination.page === 1 || isFetching}
                    className="p-1.5 rounded-md border border-white/5 text-white/40 hover:text-white hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                    disabled={pagination.page === pagination.totalPages || isFetching}
                    className="p-1.5 rounded-md border border-white/5 text-white/40 hover:text-white hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Set Bulk Fee Modal */}
      {showSetFee && (
        <SetFeeModal
          batchId={selectedBatch}
          feePeriod={feePeriod}
          periodType={periodType}
          baseFee={currentFeeAmount || batchObj?.baseFee}
          onClose={() => setShowSetFee(false)}
        />
      )}

      {/* Edit Student Fee Modal */}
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
