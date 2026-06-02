import { useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useCreateTestMutation } from "@/hooks/useTests";

export function CreateTestModal({ batchId, batchSubjects = [], onClose }) {
  const createTestMutation = useCreateTestMutation();
  
  const [title, setTitle] = useState("");
  const [subjectName, setSubjectName] = useState("");
  const [date, setDate] = useState("");
  const [maxMarks, setMaxMarks] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !subjectName || !date || !maxMarks) return;

    createTestMutation.mutate(
      {
        batchId,
        title: title.trim(),
        subjectName,
        date: new Date(date).toISOString(),
        maxMarks: Number(maxMarks),
      },
      { onSuccess: onClose }
    );
  };

  return createPortal(
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50">
      <div className="bg-surface-elevated border border-border rounded-t-[20px] sm:rounded-[var(--radius-lg)] w-full sm:max-w-lg animate-scale-in flex flex-col max-h-[85vh]">
        <div className="flex justify-between items-center p-4 sm:p-5 border-b border-border">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-text-primary">
              Schedule Test
            </h2>
            <p className="text-xs sm:text-sm text-text-muted mt-0.5">
              Create a new test for this batch
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-text-muted hover:text-text-primary hover:bg-surface-hover rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Test Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
              placeholder="e.g. Midterm Physics Exam"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Subject</label>
            <select
              required
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              className="w-full px-3 py-2 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
            >
              <option value="" disabled>Select a subject</option>
              {batchSubjects.map((sub) => (
                <option key={sub.id} value={sub.subjectName}>
                  {sub.subjectName}
                </option>
              ))}
            </select>
            {batchSubjects.length === 0 && (
              <p className="text-xs text-error mt-1">Please assign subjects to the batch first.</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Max Marks</label>
              <input
                type="number"
                required
                min="1"
                value={maxMarks}
                onChange={(e) => setMaxMarks(e.target.value)}
                className="w-full px-3 py-2 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
                placeholder="e.g. 100"
              />
            </div>
          </div>
        </form>

        <div className="p-4 sm:p-5 border-t border-border flex justify-end gap-2 mt-auto">
          <button type="button" onClick={onClose} className="px-3 py-2.5 sm:py-2 rounded-[var(--radius-md)] text-sm font-medium text-text-secondary hover:text-text-primary transition-colors">
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={createTestMutation.isPending || !title.trim() || !subjectName || !date || !maxMarks}
            className="px-5 py-2.5 sm:py-2 rounded-[var(--radius-md)] text-sm font-medium bg-accent-500 text-white hover:bg-accent-600 transition-colors disabled:opacity-50"
          >
            {createTestMutation.isPending ? "Creating..." : "Create Test"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
