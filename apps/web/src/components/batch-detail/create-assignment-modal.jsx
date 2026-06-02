import { useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useCreateAssignmentMutation } from "@/hooks/useAssignments";

export function CreateAssignmentModal({ batchId, assignableSubjects = [], defaultDueDate, onClose }) {
  const createMutation = useCreateAssignmentMutation();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [batchSubjectId, setBatchSubjectId] = useState("");
  const [dueDate, setDueDate] = useState(defaultDueDate || "");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !batchSubjectId || !dueDate) return;

    createMutation.mutate(
      {
        batchId,
        batchSubjectId,
        dueDate,
        title: title.trim(),
        description: description.trim() || null,
      },
      { onSuccess: onClose }
    );
  };

  return createPortal(
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50">
      <div className="bg-surface-elevated border border-border rounded-t-[20px] sm:rounded-[var(--radius-lg)] w-full sm:max-w-lg animate-scale-in flex flex-col max-h-[85vh]">
        <div className="flex justify-between items-center p-4 sm:p-5 border-b border-border">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-text-primary">New assignment</h2>
            <p className="text-xs sm:text-sm text-text-muted mt-0.5">Subject and due date; track completion per student.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-text-muted hover:text-text-primary hover:bg-surface-hover rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Subject</label>
            <select
              required
              value={batchSubjectId}
              onChange={(e) => setBatchSubjectId(e.target.value)}
              className="w-full px-3 py-2 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
            >
              <option value="" disabled>
                Select subject
              </option>
              {assignableSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.subjectName}
                </option>
              ))}
            </select>
            {assignableSubjects.length === 0 && (
              <p className="text-xs text-error mt-1">No subjects available for you in this batch.</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
              placeholder="e.g. Chapter 3 exercises"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Description (optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400 resize-y min-h-[72px]"
              placeholder="Instructions or link"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Due date</label>
            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
            />
          </div>
        </form>

        <div className="p-4 sm:p-5 border-t border-border flex justify-end gap-2 mt-auto">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2.5 sm:py-2 rounded-[var(--radius-md)] text-sm font-medium text-text-secondary hover:text-text-primary transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={
              createMutation.isPending ||
              !title.trim() ||
              !batchSubjectId ||
              !dueDate ||
              assignableSubjects.length === 0
            }
            className="px-5 py-2.5 sm:py-2 rounded-[var(--radius-md)] text-sm font-medium bg-accent-500 text-white hover:bg-accent-600 transition-colors disabled:opacity-50"
          >
            {createMutation.isPending ? "Creating..." : "Create"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
