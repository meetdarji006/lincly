import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Search } from "lucide-react";
import { useAssignSubjectMutation, useUpdateSubjectMutation } from "@/hooks/useBatches";
import { useTeachersQuery } from "@/hooks/useTeachers";

export function AssignSubjectModal({ batchId, editData, onClose }) {
  const assignSubjectMutation = useAssignSubjectMutation();
  const updateSubjectMutation = useUpdateSubjectMutation();
  const { data: allTeachers = [], isLoading } = useTeachersQuery();
  
  const [subjectName, setSubjectName] = useState("");
  const [searchTeacher, setSearchTeacher] = useState("");
  const [selectedTeacherId, setSelectedTeacherId] = useState(null);

  useEffect(() => {
    if (editData) {
      setSubjectName(editData.subjectName || "");
      setSelectedTeacherId(editData.teacher?.id || null);
    }
  }, [editData]);

  const filteredTeachers = allTeachers.filter(
    (t) =>
      t.name?.toLowerCase().includes(searchTeacher.toLowerCase()) ||
      t.email?.toLowerCase().includes(searchTeacher.toLowerCase())
  );

  const handleAssign = () => {
    if (!subjectName.trim() || !selectedTeacherId) return;
    
    if (editData) {
      updateSubjectMutation.mutate(
        { batchId, subjectId: editData.id, data: { subjectName: subjectName.trim(), teacherId: selectedTeacherId } },
        { onSuccess: onClose }
      );
    } else {
      assignSubjectMutation.mutate(
        { batchId, subjectName: subjectName.trim(), teacherId: selectedTeacherId },
        { onSuccess: onClose }
      );
    }
  };
  
  const isPending = editData ? updateSubjectMutation.isPending : assignSubjectMutation.isPending;

  return createPortal(
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50">
      <div className="bg-surface-elevated border border-border rounded-t-[20px] sm:rounded-[var(--radius-lg)] w-full sm:max-w-lg animate-scale-in flex flex-col max-h-[85vh]">
        <div className="flex justify-between items-center p-4 sm:p-5 border-b border-border">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-text-primary">
              {editData ? "Edit Subject" : "Assign Subject"}
            </h2>
            <p className="text-xs sm:text-sm text-text-muted mt-0.5">
              {editData ? "Update the subject and reassign the teacher" : "Add a subject and assign a teacher"}
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-text-muted hover:text-text-primary hover:bg-surface-hover rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Subject Name</label>
            <input
              type="text"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              className="w-full px-3 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
              placeholder="e.g. Mathematics"
            />
          </div>

          <div className="flex flex-col h-64">
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Select Teacher</label>
            
            <div className="relative mb-2">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                placeholder="Search teachers..."
                value={searchTeacher}
                onChange={(e) => setSearchTeacher(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
              />
            </div>
            
            <div className="flex-1 overflow-y-auto border border-border rounded-[var(--radius-md)] bg-surface/30">
              {isLoading ? (
                <div className="p-4 text-center text-text-muted text-sm">Loading teachers...</div>
              ) : filteredTeachers.length === 0 ? (
                <div className="p-4 text-center text-text-muted text-sm">No teachers found.</div>
              ) : (
                <div className="divide-y divide-border/50">
                  {filteredTeachers.map((t) => (
                    <label
                      key={t.id}
                      className={`flex items-center gap-3 p-3 cursor-pointer transition-colors ${
                        selectedTeacherId === t.id
                          ? "bg-accent-400/10"
                          : "hover:bg-surface-hover"
                      }`}
                    >
                      <input
                        type="radio"
                        name="teacher"
                        checked={selectedTeacherId === t.id}
                        onChange={() => setSelectedTeacherId(t.id)}
                        className="w-4 h-4 border-border text-accent-500 focus:ring-accent-500 bg-surface-input"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-text-primary truncate">{t.name}</p>
                        <p className="text-xs text-text-muted truncate">{t.email}</p>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
            {selectedTeacherId && !batchId && (
               <p className="text-xs text-text-muted mt-2">
                  Assigning a subject will automatically add the teacher to the batch if they aren't already.
               </p>
            )}
          </div>
        </div>

        <div className="p-4 sm:p-5 border-t border-border flex justify-end gap-2">
          <button onClick={onClose} className="px-3 py-2.5 sm:py-2 rounded-[var(--radius-md)] text-sm font-medium text-text-secondary hover:text-text-primary transition-colors">
            Cancel
          </button>
          <button
            onClick={handleAssign}
            disabled={isPending || !subjectName.trim() || !selectedTeacherId}
            className="px-5 py-2.5 sm:py-2 rounded-[var(--radius-md)] text-sm font-medium bg-accent-500 text-white hover:bg-accent-600 transition-colors disabled:opacity-50"
          >
            {isPending ? (editData ? "Saving..." : "Assigning...") : (editData ? "Save Changes" : "Assign Subject")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
