import { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useCreateAssignmentMutation } from "@/hooks/useAssignments";
import CustomSelect from "@/components/ui/CustomSelect";

export function CreateAssignmentModal({ batchId, assignableSubjects = [], defaultDueDate, onClose }) {
  const createMutation = useCreateAssignmentMutation();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [batchSubjectId, setBatchSubjectId] = useState("");
  const [dueDate, setDueDate] = useState(defaultDueDate || "");

  const subjectOptions = useMemo(() => {
    return assignableSubjects.map((sub) => ({
      value: sub.id,
      label: sub.subjectName,
    }));
  }, [assignableSubjects]);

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
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div
        className="bg-[#0c0c0c] border border-white/8 rounded-2xl w-full max-w-lg animate-scale-in flex flex-col max-h-[min(85vh,calc(100vh-2rem))] overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.6)] backdrop-blur-md"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-assignment-modal-title"
      >
        <div className="flex justify-between items-center p-4 sm:p-5 border-b border-white/8 bg-white/[0.01] shrink-0">
          <div>
            <h2 id="create-assignment-modal-title" className="text-lg sm:text-xl font-semibold text-white">
              New assignment
            </h2>
            <p className="text-xs sm:text-sm text-white/40 mt-0.5">Subject and due date; track completion per student.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-white/40 hover:text-white hover:bg-white/5 rounded-full transition-colors shrink-0 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <form id="create-assignment-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-white/60 mb-1.5">Subject</label>
            <CustomSelect
              value={batchSubjectId}
              onChange={setBatchSubjectId}
              options={subjectOptions}
              placeholder="Select subject"
              variant="sm"
              className="w-full"
            />
            {assignableSubjects.length === 0 && (
              <p className="text-xs text-rose-400 mt-1.5">No subjects available for you in this batch.</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-white/60 mb-1.5">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all duration-300"
              placeholder="e.g. Chapter 3 exercises"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-white/60 mb-1.5">Description (optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 resize-y min-h-[72px] transition-all duration-300"
              placeholder="Instructions or link"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-white/60 mb-1.5">Due date</label>
            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white outline-none focus:border-white/20 transition-all duration-300"
            />
          </div>
        </form>

        <div className="p-4 sm:p-5 border-t border-white/8 flex justify-end gap-2 bg-white/[0.01] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-sm font-semibold text-white/60 hover:text-white transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="create-assignment-form"
            disabled={
              createMutation.isPending ||
              !title.trim() ||
              !batchSubjectId ||
              !dueDate ||
              assignableSubjects.length === 0
            }
            className="px-5 py-1.5 rounded-lg text-sm font-semibold bg-white text-black hover:bg-white/90 transition-all duration-300 disabled:opacity-50 cursor-pointer"
          >
            {createMutation.isPending ? "Creating..." : "Create"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
