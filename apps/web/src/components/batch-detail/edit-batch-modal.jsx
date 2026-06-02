import { useState } from "react";
import { createPortal } from "react-dom";
import { useUpdateBatchMutation } from "@/hooks/useBatches";

export function EditBatchModal({ batch, onClose }) {
  const { mutate: updateBatch, isPending } = useUpdateBatchMutation();
  const [formData, setFormData] = useState({
    name: batch.name || "",
    standard: batch.standard || "",
    schedule: batch.schedule || "",
    status: batch.status || "active",
    feeType: batch.feeType || "monthly",
    baseFee: batch.baseFee ? String(batch.baseFee) : "",
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    updateBatch({
      batchId: batch.id,
      ...formData,
      baseFee: formData.baseFee ? Number(formData.baseFee) : 0,
    }, {
      onSuccess: onClose,
    });
  };

  return createPortal(
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-4 sm:p-0">
      <div className="bg-surface-elevated border border-border rounded-t-[20px] sm:rounded-[var(--radius-lg)] w-full sm:max-w-md p-5 sm:p-6 animate-scale-in max-h-[90vh] overflow-y-auto">
        <h2 className="text-lg font-semibold text-text-primary mb-4">Edit Batch Settings</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Batch Name</label>
            <input
              type="text" required value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-text-primary outline-none focus:border-accent-400 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Standard / Level</label>
            <input
              type="text" required value={formData.standard}
              onChange={(e) => setFormData({ ...formData, standard: e.target.value })}
              className="w-full px-4 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-text-primary outline-none focus:border-accent-400 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Schedule</label>
            <input
              type="text" value={formData.schedule}
              onChange={(e) => setFormData({ ...formData, schedule: e.target.value })}
              className="w-full px-4 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-text-primary outline-none focus:border-accent-400 text-sm"
            />
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-text-secondary mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-4 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-text-primary outline-none focus:border-accent-400 text-sm"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
          
          <div className="border-t border-border pt-4 mt-2">
            <h3 className="text-sm font-medium text-text-primary mb-3">Fee Settings</h3>
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="block text-sm font-medium text-text-secondary mb-1">Fee Type</label>
                <select
                  value={formData.feeType}
                  onChange={(e) => setFormData({ ...formData, feeType: e.target.value })}
                  className="w-full px-4 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-text-primary outline-none focus:border-accent-400 text-sm"
                >
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
              <div className="flex-1">
                <label className="block text-sm font-medium text-text-secondary mb-1">Base Fee (₹)</label>
                <input
                  type="number" min="0" value={formData.baseFee} placeholder="e.g. 5000"
                  onChange={(e) => setFormData({ ...formData, baseFee: e.target.value })}
                  className="w-full px-4 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-text-primary outline-none focus:border-accent-400 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-4 mt-2 border-t border-border">
            <button
              type="button" onClick={onClose}
              className="flex-1 py-2.5 rounded-[var(--radius-md)] border border-border text-text-secondary hover:bg-surface-hover transition-colors text-sm"
            >
              Cancel
            </button>
            <button
              type="submit" disabled={isPending}
              className="flex-1 py-2.5 rounded-[var(--radius-md)] bg-accent-500 text-white font-medium hover:bg-accent-600 transition-colors disabled:opacity-50 text-sm"
            >
              {isPending ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
