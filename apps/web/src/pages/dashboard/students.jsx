import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useStudentsQuery, useCreateStudentMutation, usePendingStudentsQuery, useApproveStudentMutation, useRejectStudentMutation, useDeleteStudentMutation } from "@/hooks/useStudents";
import { useBatchesQuery } from "@/hooks/useBatches";
import { useMyInstituteQuery, useGenerateInviteLinkMutation, useDeleteInviteLinkMutation } from "@/hooks/useInstitutes";
import { UserPlus, ChevronRight, Search, X, ChevronLeft, Loader2, Link as LinkIcon, Check, XCircle, Trash2, Plus, Users, Edit2 } from "lucide-react";
import StudentPerformancePanel from "./student-performance";
import { EditStudentModal } from "@/components/batch-detail/edit-student-modal";
import { EmptyState } from "@/components/EmptyState";
import { toast } from "@/stores/toast-store";

const LIMIT = 20;

function useDebounce(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function StudentsList() {
  const [activeTab, setActiveTab] = useState("active");
  const { mutate: createStudent, isPending: isCreating } = useCreateStudentMutation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [pendingBatchId, setPendingBatchId] = useState("");
  const debouncedSearch = useDebounce(searchInput, 350);

  useEffect(() => { setPage(1); }, [debouncedSearch]);

  const { data: institute } = useMyInstituteQuery();
  const { data: batches = [] } = useBatchesQuery();
  const { data: activeData, isLoading: isLoadingActive, isFetching: isFetchingActive } = useStudentsQuery({
    search: debouncedSearch,
    page,
    limit: LIMIT,
  });
  
  const { data: pendingStudents = [], isLoading: isLoadingPending } = usePendingStudentsQuery(pendingBatchId || undefined);
  const { mutate: approveStudent, isPending: isApproving } = useApproveStudentMutation();
  const { mutate: rejectStudent, isPending: isRejecting } = useRejectStudentMutation();
  const { mutate: deleteStudent, isPending: isDeleting } = useDeleteStudentMutation();
  const { mutate: generateInviteLink, isPending: isGeneratingInvite } = useGenerateInviteLinkMutation();
  const { mutate: deleteInviteLink, isPending: isDeletingInvite } = useDeleteInviteLinkMutation();

  const students = activeData?.students ?? [];
  const total = activeData?.total ?? 0;
  const totalPages = activeData?.totalPages ?? 1;

  const [formData, setFormData] = useState({
    name: "", email: "", phone: "", parentName: "", parentPhone: "", standard: ""
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    createStudent(formData, {
      onSuccess: () => {
        setIsModalOpen(false);
        setFormData({ name: "", email: "", phone: "", parentName: "", parentPhone: "", standard: "" });
      },
    });
  };

  const handleCopyInvite = () => {
    if (!institute?.inviteCode) {
      toast.error("Invite code not found");
      return;
    }
    const url = `${window.location.origin}/join/${institute.inviteCode}`;
    navigator.clipboard.writeText(url);
    toast.success("Invite link copied to clipboard!");
  };

  const handleDeleteStudent = (e, studentId) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to permanently delete this student? This cannot be undone.")) return;
    deleteStudent(studentId);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">Students</h1>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsInviteModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/15 text-white border border-white/10 rounded-lg text-sm font-medium transition-colors"
          >
            <LinkIcon size={15} />
            <span className="hidden sm:inline">Invite Link</span>
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-white/90 text-black rounded-lg text-sm font-medium transition-colors"
          >
            <UserPlus size={15} />
            <span className="hidden sm:inline">Add Student</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </div>

      <div className="flex gap-4 border-b border-white/10 mb-6">
        <button
          onClick={() => setActiveTab("active")}
          className={`pb-3 text-sm font-medium transition-colors border-b-2 ${activeTab === "active" ? "border-white text-white" : "border-transparent text-white/50 hover:text-white/80"}`}
        >
          Active Students
        </button>
        <button
          onClick={() => setActiveTab("pending")}
          className={`pb-3 text-sm font-medium transition-colors border-b-2 flex items-center gap-2 ${activeTab === "pending" ? "border-white text-white" : "border-transparent text-white/50 hover:text-white/80"}`}
        >
          Pending Requests
          {pendingStudents.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-[10px] font-bold">
              {pendingStudents.length}
            </span>
          )}
        </button>
      </div>

      {activeTab === "active" && (
        <>
          <div className="relative mb-4">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" />
            <input
              id="student-search"
              type="text"
              placeholder="Search by name, email or standard…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-9 pr-9 py-2.5 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-colors"
            />
            {isFetchingActive && !isLoadingActive && (
              <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 animate-spin" />
            )}
            {searchInput && !isFetchingActive && (
              <button
                onClick={() => { setSearchInput(""); setPage(1); }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden">
            {!isLoadingActive && total > 0 && (
              <div className="px-5 py-2.5 border-b border-white/8 bg-white/[0.01] flex items-center justify-between">
                <span className="text-xs text-white/35">
                  {debouncedSearch
                    ? `${total} result${total !== 1 ? "s" : ""} for "${debouncedSearch}"`
                    : `${total} student${total !== 1 ? "s" : ""}`}
                </span>
                {totalPages > 1 && (
                  <span className="text-xs text-white/35">
                    Page {page} of {totalPages}
                  </span>
                )}
              </div>
            )}

            {isLoadingActive ? (
              <div className="flex flex-col items-center justify-center py-32 w-full gap-3 text-white/30">
                <Loader2 className="h-10 w-10 animate-spin text-white/60" />
                <span className="text-sm font-medium text-white/40">Loading students...</span>
              </div>
            ) : students.length === 0 ? (
              <div className="p-8">
                {debouncedSearch ? (
                  <EmptyState 
                    icon={Search}
                    title="No students found"
                    description={`No active students match the search term "${debouncedSearch}".`}
                    action={
                      <button onClick={() => { setSearchInput(""); setPage(1); }} className="px-4 py-2 bg-white/10 hover:bg-white/15 text-white rounded-lg text-sm font-medium transition-colors">
                        Clear Search
                      </button>
                    }
                  />
                ) : (
                  <EmptyState 
                    icon={Users}
                    title="No students yet"
                    description="You haven't added any students to your institute yet. Add your first student manually or invite them via link."
                    action={
                      <button onClick={() => setIsModalOpen(true)} className="px-4 py-2 bg-white hover:bg-white/90 text-black rounded-lg text-sm font-medium transition-colors flex items-center gap-2 mx-auto">
                        <UserPlus size={16} /> Add First Student
                      </button>
                    }
                  />
                )}
              </div>
            ) : (
              <>
                <table className="w-full text-left border-collapse hidden sm:table">
                  <thead>
                    <tr className="border-b border-white/8 bg-white/[0.01]">
                      <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Name</th>
                      <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Standard</th>
                      <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Batches</th>
                      <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Phone</th>
                      <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Parent Phone</th>
                      <th className="px-5 py-3 w-8"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student) => (
                      <tr
                        key={student.id}
                        onClick={() => setSelectedStudent({ id: student.id, name: student.name })}
                        className="border-b border-white/5 last:border-0 hover:bg-white/[0.015] transition-colors cursor-pointer group"
                      >
                        <td className="px-5 py-3.5 text-sm text-white font-medium">
                          <div>{student.name}</div>
                          <div className="text-xs text-white/35 font-normal mt-0.5">{student.email}</div>
                        </td>
                        <td className="px-5 py-3.5 text-sm text-white/50">{student.standard}</td>
                        <td className="px-5 py-3.5 text-sm">
                          <div className="flex flex-wrap gap-1.5">
                            {student.batches?.length > 0 ? (
                              student.batches.map(b => (
                                <span key={b.id} className="px-2 py-0.5 text-[10px] font-semibold bg-white/10 text-white/70 border border-white/10 rounded-md whitespace-nowrap">
                                  {b.name}
                                </span>
                              ))
                            ) : (
                              <span className="px-2 py-0.5 text-[10px] bg-white/5 text-white/30 border border-white/5 rounded-md whitespace-nowrap italic">Unassigned</span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-sm text-white/50">{student.phone}</td>
                        <td className="px-5 py-3.5 text-sm text-white/50">{student.parentPhone}</td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2 justify-end">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingStudent(student);
                              }}
                              title="Edit student"
                              className="p-1.5 rounded-lg text-white/20 hover:text-white hover:bg-white/5 transition-colors opacity-0 group-hover:opacity-100"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={(e) => handleDeleteStudent(e, student.id)}
                              disabled={isDeleting}
                              title="Delete student"
                              className="p-1.5 rounded-lg text-white/20 hover:text-red-400 hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100"
                            >
                              <Trash2 size={14} />
                            </button>
                            <ChevronRight size={15} className="text-white/20 group-hover:text-white/50 transition-colors" />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Mobile card list — always shows delete button (no hover on touch) */}
                <div className="sm:hidden divide-y divide-white/5">
                  {students.map((student) => (
                    <div
                      key={student.id}
                      className="flex items-center justify-between px-4 py-3.5 hover:bg-white/[0.015] transition-colors"
                    >
                      <div
                        className="flex-1 min-w-0 cursor-pointer"
                        onClick={() => setSelectedStudent({ id: student.id, name: student.name })}
                      >
                        <div className="text-sm text-white font-medium truncate">{student.name}</div>
                        <div className="text-xs text-white/35 mt-0.5 truncate">{student.email}</div>
                        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                          {student.standard && (
                            <span className="text-[10px] text-white/40">{student.standard}</span>
                          )}
                          {student.batches?.length > 0 ? (
                            student.batches.map(b => (
                              <span key={b.id} className="px-1.5 py-0.5 text-[10px] font-semibold bg-white/10 text-white/60 border border-white/10 rounded-md whitespace-nowrap">
                                {b.name}
                              </span>
                            ))
                          ) : (
                            <span className="text-[10px] text-white/25 italic">Unassigned</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-3 shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingStudent(student);
                          }}
                          title="Edit student"
                          className="p-2 rounded-lg text-white/30 hover:text-white hover:bg-white/5 transition-colors"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={(e) => handleDeleteStudent(e, student.id)}
                          disabled={isDeleting}
                          title="Delete student"
                          className="p-2 rounded-lg text-white/30 hover:text-red-400 hover:bg-red-500/10 active:bg-red-500/20 transition-colors"
                        >
                          <Trash2 size={15} />
                        </button>
                        <ChevronRight
                          size={15}
                          className="text-white/20"
                          onClick={() => setSelectedStudent({ id: student.id, name: student.name })}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-between px-5 py-3 border-t border-white/8 bg-white/[0.01]">
                    <button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white/50 hover:text-white hover:bg-white/5 rounded-lg disabled:opacity-40 transition-colors"><ChevronLeft size={14} />Previous</button>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let p = totalPages <= 5 ? i + 1 : page <= 3 ? i + 1 : page >= totalPages - 2 ? totalPages - 4 + i : page - 2 + i;
                        return (
                          <button key={p} onClick={() => setPage(p)} className={`w-7 h-7 text-xs rounded-lg font-medium transition-colors ${p === page ? "bg-white text-black font-semibold" : "text-white/50 hover:bg-white/5 hover:text-white"}`}>{p}</button>
                        );
                      })}
                    </div>
                    <button disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white/50 hover:text-white hover:bg-white/5 rounded-lg disabled:opacity-40 transition-colors">Next<ChevronRight size={14} /></button>
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}

      {activeTab === "pending" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white/[0.02] border border-white/8 rounded-2xl p-4">
            <h3 className="text-sm font-medium text-white/70">Filter Requests</h3>
            <select
              value={pendingBatchId}
              onChange={(e) => setPendingBatchId(e.target.value)}
              className="px-3 py-1.5 bg-[#0a0a0a] border border-white/8 rounded-lg text-sm text-white outline-none focus:border-white/20 transition-all select-dark min-w-[200px]"
            >
              <option value="">All Batches</option>
              {batches.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
          <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden">
          {isLoadingPending ? (
            <div className="flex flex-col items-center justify-center py-32 w-full gap-3 text-white/30">
              <Loader2 className="h-10 w-10 animate-spin text-white/60" />
            </div>
          ) : pendingStudents.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-white/35 text-sm">No pending join requests.</p>
            </div>
          ) : (
            <>
              <table className="w-full text-left border-collapse hidden sm:table">
              <thead>
                <tr className="border-b border-white/8 bg-white/[0.01]">
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Requested By</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Requested Batch</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Standard</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Phone</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Parent Phone</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingStudents.map((req) => (
                  <tr key={req.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.015] transition-colors">
                    <td className="px-5 py-3.5 text-sm text-white font-medium">
                      <div>{req.name}</div>
                      <div className="text-xs text-white/35 font-normal mt-0.5">{req.email}</div>
                    </td>
                    <td className="px-5 py-3.5 text-sm">
                      <span className="px-2 py-0.5 text-[10px] font-semibold bg-white/10 text-white/70 border border-white/10 rounded-md whitespace-nowrap">
                        {req.batchName || "N/A"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-white/50">{req.standard}</td>
                    <td className="px-5 py-3.5 text-sm text-white/50">{req.phone}</td>
                    <td className="px-5 py-3.5 text-sm text-white/50">{req.parentPhone}</td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => rejectStudent(req.id)}
                          disabled={isApproving || isRejecting}
                          className="px-3 py-1.5 flex items-center gap-1.5 rounded-lg border border-red-500/20 text-red-400 hover:bg-red-500/10 text-xs font-medium transition-colors"
                        >
                          <XCircle size={14} /> Reject
                        </button>
                        <button
                          onClick={() => approveStudent(req.id)}
                          disabled={isApproving || isRejecting}
                          className="px-3 py-1.5 flex items-center gap-1.5 rounded-lg bg-white text-black hover:bg-white/90 text-xs font-medium transition-colors"
                        >
                          <Check size={14} /> Approve
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            <div className="sm:hidden divide-y divide-white/5">
              {pendingStudents.map((req) => (
                <div key={req.id} className="p-4 hover:bg-white/[0.015] transition-colors">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <div className="text-sm text-white font-medium">{req.name}</div>
                      <div className="text-xs text-white/35 mt-0.5">{req.email}</div>
                    </div>
                    <span className="px-2 py-0.5 text-[10px] font-semibold bg-white/10 text-white/70 border border-white/10 rounded-md">
                      {req.batchName || "N/A"}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-white/50">
                    {req.standard && <span>Std: {req.standard}</span>}
                    {req.phone && <span>Ph: {req.phone}</span>}
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-4 border-t border-white/5">
                    <button
                      onClick={() => rejectStudent(req.id)}
                      disabled={isApproving || isRejecting}
                      className="flex-1 py-2 flex justify-center items-center gap-1.5 rounded-lg border border-red-500/20 text-red-400 hover:bg-red-500/10 text-xs font-medium transition-colors"
                    >
                      <XCircle size={14} /> Reject
                    </button>
                    <button
                      onClick={() => approveStudent(req.id)}
                      disabled={isApproving || isRejecting}
                      className="flex-1 py-2 flex justify-center items-center gap-1.5 rounded-lg bg-white text-black hover:bg-white/90 text-xs font-medium transition-colors"
                    >
                      <Check size={14} /> Approve
                    </button>
                  </div>
                </div>
              ))}
            </div>
            </>
          )}
        </div>
      </div>
      )}

      {selectedStudent && (
        <StudentPerformancePanel
          studentId={selectedStudent.id}
          studentName={selectedStudent.name}
          onClose={() => setSelectedStudent(null)}
        />
      )}

      {isModalOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#0a0a0a] border border-white/10 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 relative z-[101]">
            <div className="flex justify-between items-center p-5 border-b border-white/5">
              <div>
                <h2 className="text-lg font-semibold text-white">Add New Student</h2>
                <p className="text-xs text-white/50 mt-0.5">Manually register a student to your institute</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/5 text-white/50 hover:text-white rounded-lg transition-colors">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-white/50 mb-1">Full Name</label>
                  <input type="text" required placeholder="e.g. John Doe" value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-white/50 mb-1">Email Address</label>
                  <input type="email" required placeholder="john@example.com" value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/50 mb-1">Phone Number</label>
                  <input type="tel" required placeholder="e.g. +91 98765 43210" value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/50 mb-1">Standard/Grade</label>
                  <input type="text" required placeholder="e.g. 10th Science" value={formData.standard}
                    onChange={(e) => setFormData({ ...formData, standard: e.target.value })}
                    className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/50 mb-1">Parent's Name</label>
                  <input type="text" required placeholder="e.g. Robert Doe" value={formData.parentName}
                    onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                    className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/50 mb-1">Parent's Phone</label>
                  <input type="tel" required placeholder="e.g. +91 98765 43210" value={formData.parentPhone}
                    onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
                    className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20" />
                </div>
              </div>
              <div className="flex gap-3 mt-6 pt-4 border-t border-white/5">
                <button type="button" onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 rounded-lg border border-white/8 text-white/50 hover:text-white hover:bg-white/5 transition-colors text-sm">
                  Cancel
                </button>
                <button type="submit" disabled={isCreating}
                  className="flex-1 py-2.5 rounded-lg bg-white text-black font-medium hover:bg-white/90 transition-colors disabled:opacity-50 text-sm">
                  {isCreating ? "Adding..." : "Add Student"}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {isInviteModalOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#0a0a0a] border border-white/10 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 p-6 space-y-5 relative z-[101]">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-white">Student Invite Link</h2>
              <button onClick={() => setIsInviteModalOpen(false)} className="p-2 hover:bg-white/5 text-white/50 hover:text-white rounded-lg transition-colors">
                <X size={18} />
              </button>
            </div>
            
            {!institute?.inviteCode ? (
              <div className="text-center py-6 space-y-4">
                <p className="text-sm text-white/60">Generate a unique invite link for students to join your institute automatically.</p>
                <button
                  onClick={() => generateInviteLink(undefined, { onSuccess: () => toast.success("Invite link generated") })}
                  disabled={isGeneratingInvite}
                  className="flex items-center gap-2 px-6 py-2.5 mx-auto bg-white hover:bg-white/90 text-black rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                >
                  {isGeneratingInvite ? <Loader2 className="animate-spin" size={16} /> : <Plus size={16} />}
                  Generate Link
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-white/60">Share this link with your students. They can request to join your institute directly.</p>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center p-3 bg-white/[0.03] border border-white/10 rounded-lg">
                    <span className="text-sm text-white/80 truncate font-mono select-all">
                      {window.location.origin}/join/{institute.inviteCode}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={handleCopyInvite}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-white text-black hover:bg-white/90 rounded-lg text-sm font-medium transition-colors"
                    >
                      <LinkIcon size={16} /> Copy Link
                    </button>
                    <button
                      onClick={() => deleteInviteLink(undefined, { onSuccess: () => toast.success("Invite link deleted") })}
                      disabled={isDeletingInvite}
                      className="flex items-center justify-center gap-2 px-4 py-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/10 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                    >
                      {isDeletingInvite ? <Loader2 className="animate-spin" size={16} /> : <Trash2 size={16} />} Delete
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {editingStudent && (
        <EditStudentModal
          student={editingStudent}
          onClose={() => setEditingStudent(null)}
        />
      )}
    </div>
  );
}
