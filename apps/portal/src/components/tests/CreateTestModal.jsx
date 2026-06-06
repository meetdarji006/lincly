import { useState, useMemo } from "react";
import { useCreateTestMutation } from "@/hooks/useTests";
import CustomSelect from "@/components/ui/CustomSelect";
import { Modal } from "@lincly/ui-kit";

export function CreateTestModal({ batchId, batchSubjects = [], onClose }) {
  const createTestMutation = useCreateTestMutation();

  const [title, setTitle] = useState("");
  const [subjectName, setSubjectName] = useState("");
  const [date, setDate] = useState("");
  const [maxMarks, setMaxMarks] = useState("");

  const subjectOptions = useMemo(() => {
    return batchSubjects.map((sub) => ({
      value: sub.subjectName,
      label: sub.subjectName,
    }));
  }, [batchSubjects]);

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

  return (
    <Modal
      open={true}
      onClose={onClose}
      title="Schedule Test"
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-sm font-semibold text-white/60 hover:text-white transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="create-test-form"
            disabled={createTestMutation.isPending || !title.trim() || !subjectName || !date || !maxMarks}
            className="px-5 py-1.5 rounded-lg text-sm font-semibold bg-white text-black hover:bg-white/90 transition-all duration-300 disabled:opacity-50 cursor-pointer"
          >
            {createTestMutation.isPending ? "Creating..." : "Create Test"}
          </button>
        </>
      }
    >
      <form id="create-test-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-white/60 mb-1.5">Test Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all duration-300"
            placeholder="e.g. Midterm Physics Exam"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-white/60 mb-1.5">Subject</label>
          <CustomSelect
            value={subjectName}
            onChange={setSubjectName}
            options={subjectOptions}
            placeholder="Select a subject"
            variant="sm"
            className="w-full"
          />
          {batchSubjects.length === 0 && (
            <p className="text-xs text-rose-400 mt-1.5">Please assign subjects to the batch first.</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-white/60 mb-1.5">Date</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white outline-none focus:border-white/20 transition-all duration-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-white/60 mb-1.5">Max Marks</label>
            <input
              type="number"
              required
              min="1"
              value={maxMarks}
              onChange={(e) => setMaxMarks(e.target.value)}
              className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white outline-none focus:border-white/20 transition-all duration-300"
              placeholder="e.g. 100"
            />
          </div>
        </div>
      </form>
    </Modal>
  );
}
