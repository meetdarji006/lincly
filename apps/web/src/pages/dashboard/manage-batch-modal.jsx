import { useState } from "react";
import { useStudentsQuery } from "@/hooks/useStudents";
import { useTeachersQuery } from "@/hooks/useTeachers";
import { useAssignStudentsMutation, useAssignTeachersMutation } from "@/hooks/useBatches";
import { X, Search } from "lucide-react";

export default function ManageBatchModal({ batch, onClose }) {
  const isStudents = batch.type === 'students';
  
  // Need to fetch students or teachers depending on type
  const { data: studentData, isLoading: loadingStudents } = useStudentsQuery({ limit: 200 });
  const allStudents = studentData?.students ?? [];
  const { data: allTeachers = [], isLoading: loadingTeachers } = useTeachersQuery();
  
  const assignStudentsMutation = useAssignStudentsMutation();
  const assignTeachersMutation = useAssignTeachersMutation();
  
  const isPending = assignStudentsMutation.isPending || assignTeachersMutation.isPending;
  const isLoading = isStudents ? loadingStudents : loadingTeachers;
  const dataList = isStudents ? allStudents : allTeachers;

  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState(new Set());

  const filteredData = dataList.filter(item => 
    item.name.toLowerCase().includes(search.toLowerCase()) || 
    item.email.toLowerCase().includes(search.toLowerCase())
  );

  const toggleSelection = (id) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const handleAssign = () => {
    const userIds = Array.from(selectedIds);
    if (userIds.length === 0) return;

    if (isStudents) {
      assignStudentsMutation.mutate(
        { batchId: batch.id, userIds },
        { onSuccess: onClose }
      );
    } else {
      assignTeachersMutation.mutate(
        { batchId: batch.id, userIds },
        { onSuccess: onClose }
      );
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-surface-elevated border border-border rounded-[var(--radius-lg)] w-full max-w-lg animate-scale-in flex flex-col max-h-[85vh]">
        
        <div className="flex justify-between items-center p-5 border-b border-border">
          <div>
            <h2 className="text-xl font-semibold text-text-primary">
              Assign {isStudents ? "Students" : "Teachers"}
            </h2>
            <p className="text-sm text-text-muted mt-1">To batch: <span className="text-accent-400 font-medium">{batch.name}</span></p>
          </div>
          <button onClick={onClose} className="p-2 text-text-muted hover:text-text-primary hover:bg-surface-hover rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-5 border-b border-border">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              placeholder={`Search ${isStudents ? 'students' : 'teachers'}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {isLoading ? (
            <div className="p-8 text-center text-text-muted text-sm">Loading...</div>
          ) : filteredData.length === 0 ? (
            <div className="p-8 text-center text-text-muted text-sm">No results found.</div>
          ) : (
            <div className="space-y-1">
              {filteredData.map(item => (
                <label 
                  key={item.id} 
                  className={`flex items-center gap-4 p-3 rounded-[var(--radius-md)] cursor-pointer transition-colors ${selectedIds.has(item.id) ? 'bg-accent-400/10 border border-accent-400/20' : 'hover:bg-surface-hover border border-transparent'}`}
                >
                  <input 
                    type="checkbox"
                    checked={selectedIds.has(item.id)}
                    onChange={() => toggleSelection(item.id)}
                    className="w-4 h-4 rounded border-border text-accent-500 focus:ring-accent-500 bg-surface-input"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text-primary truncate">{item.name}</p>
                    <p className="text-xs text-text-muted truncate">{item.email}</p>
                  </div>
                  {isStudents && (
                    <span className="text-xs text-text-secondary whitespace-nowrap">Std: {item.standard}</span>
                  )}
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 border-t border-border flex justify-between items-center bg-surface-elevated rounded-b-[var(--radius-lg)]">
          <span className="text-sm text-text-secondary">
            {selectedIds.size} selected
          </span>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-[var(--radius-md)] text-sm font-medium text-text-secondary hover:text-text-primary transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleAssign}
              disabled={isPending || selectedIds.size === 0}
              className="px-6 py-2 rounded-[var(--radius-md)] text-sm font-medium bg-accent-500 text-white hover:bg-accent-600 transition-colors disabled:opacity-50"
            >
              {isPending ? "Saving..." : "Save Assignments"}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
