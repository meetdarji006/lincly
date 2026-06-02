import { useState } from "react";
import { createPortal } from "react-dom";
import { Search, X } from "lucide-react";
import { 
  useAssignStudentsMutation, 
  useAssignTeachersMutation,
  useCreateAndAssignStudentMutation,
  useCreateAndAssignTeacherMutation
} from "@/hooks/useBatches";
import { useStudentsQuery } from "@/hooks/useStudents";
import { useTeachersQuery } from "@/hooks/useTeachers";

export function AssignModal({ type, batchId, batchStandard, existingStudentIds, existingTeacherIds, onClose }) {
  const isStudents = type === "students";
  const [modalTab, setModalTab] = useState("existing"); // "existing" or "new"

  const { data: studentData, isLoading: loadingStudents } = useStudentsQuery({ limit: 200 });
  const allStudents = studentData?.students ?? [];

  const { data: allTeachers = [], isLoading: loadingTeachers } = useTeachersQuery();

  const assignStudentsMutation = useAssignStudentsMutation();
  const assignTeachersMutation = useAssignTeachersMutation();
  const createAndAssignStudentMutation = useCreateAndAssignStudentMutation();
  const createAndAssignTeacherMutation = useCreateAndAssignTeacherMutation();

  const isAssigning = assignStudentsMutation.isPending || assignTeachersMutation.isPending;
  const isCreating = createAndAssignStudentMutation.isPending || createAndAssignTeacherMutation.isPending;
  const isPending = isAssigning || isCreating;
  const isLoading = isStudents ? loadingStudents : loadingTeachers;

  const existingIds = isStudents ? existingStudentIds : existingTeacherIds;
  const dataList = (isStudents ? allStudents : allTeachers).filter((item) => !existingIds.includes(item.id));

  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState(new Set());

  // Form state for creating new
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    parentName: "",
    parentPhone: "",
  });

  const filteredData = dataList.filter(
    (item) =>
      item.name?.toLowerCase().includes(search.toLowerCase()) ||
      item.email?.toLowerCase().includes(search.toLowerCase())
  );

  const toggleSelection = (id) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const handleAssign = () => {
    if (modalTab === "existing") {
      const userIds = Array.from(selectedIds);
      if (userIds.length === 0) return;

      if (isStudents) {
        assignStudentsMutation.mutate({ batchId, userIds }, { onSuccess: onClose });
      } else {
        assignTeachersMutation.mutate({ batchId, userIds }, { onSuccess: onClose });
      }
    } else {
      // Create new
      if (isStudents) {
        createAndAssignStudentMutation.mutate(
          { 
            batchId, 
            name: formData.name, 
            email: formData.email, 
            phone: formData.phone, 
            standard: batchStandard,
            parentName: formData.parentName || "Not Provided",
            parentPhone: formData.parentPhone || formData.phone || "0000000000"
          },
          { onSuccess: onClose }
        );
      } else {
        createAndAssignTeacherMutation.mutate(
          { batchId, name: formData.name, email: formData.email, phone: formData.phone },
          { onSuccess: onClose }
        );
      }
    }
  };

  return createPortal(
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50">
      <div className="bg-surface-elevated border border-border rounded-t-[20px] sm:rounded-[var(--radius-lg)] w-full sm:max-w-lg animate-scale-in flex flex-col max-h-[85vh]">
        <div className="flex justify-between items-center p-4 sm:p-5 border-b border-border">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-text-primary">
              Add {isStudents ? "Students" : "Teachers"}
            </h2>
            <p className="text-xs sm:text-sm text-text-muted mt-0.5">
              Add to this batch
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-text-muted hover:text-text-primary hover:bg-surface-hover rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="flex px-4 sm:px-5 border-b border-border">
          <button
            onClick={() => setModalTab("existing")}
            className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors ${
              modalTab === "existing" ? "border-accent-400 text-accent-400" : "border-transparent text-text-muted hover:text-text-secondary"
            }`}
          >
            Assign Existing
          </button>
          <button
            onClick={() => setModalTab("new")}
            className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors ${
              modalTab === "new" ? "border-accent-400 text-accent-400" : "border-transparent text-text-muted hover:text-text-secondary"
            }`}
          >
            Create New
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {modalTab === "existing" ? (
            <>
              <div className="p-2 sm:p-3">
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                  <input
                    type="text"
                    placeholder={`Search ${isStudents ? "students" : "teachers"}...`}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-3 sm:py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-base sm:text-sm text-text-primary outline-none focus:border-accent-400"
                  />
                </div>
              </div>
              {isLoading ? (
                <div className="p-8 text-center text-text-muted text-sm">Loading...</div>
              ) : filteredData.length === 0 ? (
                <div className="p-8 text-center text-text-muted text-sm">
                  {dataList.length === 0 ? `All ${isStudents ? "students" : "teachers"} are already assigned.` : "No results found."}
                </div>
              ) : (
                <div className="space-y-1 px-2 pb-2">
                  {filteredData.map((item) => (
                    <label
                      key={item.id}
                      className={`flex items-center gap-3 p-3 rounded-[var(--radius-md)] cursor-pointer transition-colors ${
                        selectedIds.has(item.id)
                          ? "bg-accent-400/10 border border-accent-400/20"
                          : "hover:bg-surface-hover active:bg-surface-hover border border-transparent"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.has(item.id)}
                        onChange={() => toggleSelection(item.id)}
                        className="w-5 h-5 sm:w-4 sm:h-4 rounded border-border text-accent-500 focus:ring-accent-500 bg-surface-input shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-text-primary truncate">{item.name}</p>
                        <p className="text-xs text-text-muted truncate">{item.email}</p>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
                  placeholder="John Doe"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1.5">Email Address</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData(p => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
                  placeholder="john@example.com"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1.5">Phone Number</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData(p => ({ ...p, phone: e.target.value }))}
                  className="w-full px-3 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
                  placeholder="+1234567890"
                />
              </div>
              {isStudents && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-text-secondary mb-1.5">Parent Name</label>
                    <input
                      type="text"
                      value={formData.parentName}
                      onChange={(e) => setFormData(p => ({ ...p, parentName: e.target.value }))}
                      className="w-full px-3 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
                      placeholder="Jane Doe"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-text-secondary mb-1.5">Parent Phone</label>
                    <input
                      type="tel"
                      value={formData.parentPhone}
                      onChange={(e) => setFormData(p => ({ ...p, parentPhone: e.target.value }))}
                      className="w-full px-3 py-2.5 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
                      placeholder="+1987654321"
                    />
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div className="p-4 sm:p-5 border-t border-border flex justify-between items-center">
          {modalTab === "existing" ? (
            <span className="text-sm text-text-secondary">{selectedIds.size} selected</span>
          ) : (
            <span className="text-xs text-text-muted">Password will be generated automatically</span>
          )}
          <div className="flex gap-2">
            <button onClick={onClose} className="px-3 py-2.5 sm:py-2 rounded-[var(--radius-md)] text-sm font-medium text-text-secondary hover:text-text-primary transition-colors">
              Cancel
            </button>
            <button
              onClick={handleAssign}
              disabled={isPending || (modalTab === "existing" && selectedIds.size === 0) || (modalTab === "new" && (!formData.name || !formData.email))}
              className="px-5 py-2.5 sm:py-2 rounded-[var(--radius-md)] text-sm font-medium bg-accent-500 text-white hover:bg-accent-600 transition-colors disabled:opacity-50"
            >
              {isPending ? "Saving..." : modalTab === "existing" ? "Assign Selected" : "Create & Assign"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
