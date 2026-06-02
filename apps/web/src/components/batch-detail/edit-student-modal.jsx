import { useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useUpdateStudentMutation } from "@/hooks/useStudents";

export function EditStudentModal({ student, onClose }) {
  const updateMutation = useUpdateStudentMutation();
  const isPending = updateMutation.isPending;

  const [formData, setFormData] = useState({
    name: student.name || "",
    email: student.email || "",
    phone: student.phone || "",
    standard: student.standard || "",
    parentName: student.parentName || "",
    parentPhone: student.parentPhone || "",
  });

  const handleSave = () => {
    updateMutation.mutate(
      { studentId: student.id, ...formData },
      { onSuccess: onClose }
    );
  };

  return createPortal(
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50">
      <div className="bg-surface-elevated border border-border rounded-t-[20px] sm:rounded-[var(--radius-lg)] w-full sm:max-w-lg animate-scale-in flex flex-col max-h-[85vh]">
        <div className="flex justify-between items-center p-4 sm:p-5 border-b border-border">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-text-primary">
              Edit Student
            </h2>
            <p className="text-xs sm:text-sm text-text-muted mt-0.5">
              Update details for {student.name}
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-text-muted hover:text-text-primary hover:bg-surface-hover rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Full Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))}
              className="w-full px-3 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Email Address</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData(p => ({ ...p, email: e.target.value }))}
              className="w-full px-3 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Phone Number</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData(p => ({ ...p, phone: e.target.value }))}
                className="w-full px-3 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Standard/Grade</label>
              <input
                type="text"
                value={formData.standard}
                onChange={(e) => setFormData(p => ({ ...p, standard: e.target.value }))}
                className="w-full px-3 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Parent Name</label>
              <input
                type="text"
                value={formData.parentName}
                onChange={(e) => setFormData(p => ({ ...p, parentName: e.target.value }))}
                className="w-full px-3 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Parent Phone</label>
              <input
                type="tel"
                value={formData.parentPhone}
                onChange={(e) => setFormData(p => ({ ...p, parentPhone: e.target.value }))}
                className="w-full px-3 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
              />
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 border-t border-border flex justify-end gap-2">
          <button onClick={onClose} className="px-3 py-2.5 sm:py-2 rounded-[var(--radius-md)] text-sm font-medium text-text-secondary hover:text-text-primary transition-colors">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isPending || !formData.name || !formData.email}
            className="px-5 py-2.5 sm:py-2 rounded-[var(--radius-md)] text-sm font-medium bg-accent-500 text-white hover:bg-accent-600 transition-colors disabled:opacity-50"
          >
            {isPending ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
