import React, { useState, useEffect } from "react";
import {
  useStudentsQuery,
  usePendingStudentsQuery,
  useApproveStudentMutation,
  useRejectStudentMutation,
  useDeleteStudentMutation,
} from "@/hooks/useStudents";
import { useBatchesQuery } from "@/hooks/useBatches";
import {
  UserPlus,
  Link as LinkIcon,
  Check,
  XCircle,
  Trash2,
  Users,
  Edit2,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import StudentPerformancePanel from "./student-performance";
import { EditStudentModal } from "@/components/batch-detail/edit-student-modal";
import AddStudentModal from "@/components/students/AddStudentModal";
import InviteLinkModal from "@/components/students/InviteLinkModal";
import { PageHeader, FilterBar, DataTable, EmptyState } from "@lincly/ui-kit";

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
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [pendingBatchId, setPendingBatchId] = useState("");
  const debouncedSearch = useDebounce(searchInput, 350);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const { data: batches = [] } = useBatchesQuery();
  const { data: activeData, isLoading: isLoadingActive } = useStudentsQuery({
    search: debouncedSearch,
    page,
    limit: LIMIT,
  });

  const { data: pendingStudents = [], isLoading: isLoadingPending } = usePendingStudentsQuery(
    pendingBatchId || undefined
  );
  const { mutate: approveStudent, isPending: isApproving } = useApproveStudentMutation();
  const { mutate: rejectStudent, isPending: isRejecting } = useRejectStudentMutation();
  const { mutate: deleteStudent, isPending: isDeleting } = useDeleteStudentMutation();

  const students = activeData?.students ?? [];
  const total = activeData?.total ?? 0;
  const totalPages = activeData?.totalPages ?? 1;

  const handleDeleteStudent = (e, studentId) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to permanently delete this student? This cannot be undone.")) return;
    deleteStudent(studentId);
  };

  const activeColumns = [
    {
      header: "Name",
      key: "name",
      render: (student) => (
        <div>
          <div className="text-sm font-semibold text-white">{student.name}</div>
          <div className="text-xs text-white/35 font-medium mt-0.5">{student.email}</div>
        </div>
      ),
    },
    {
      header: "Standard",
      key: "standard",
      render: (student) => <span className="text-white/50">{student.standard}</span>,
    },
    {
      header: "Batches",
      key: "batches",
      render: (student) => (
        <div className="flex flex-wrap gap-1.5">
          {student.batches?.length > 0 ? (
            student.batches.map((b) => (
              <span
                key={b.id}
                className="px-2 py-0.5 text-[10px] font-bold bg-white/5 text-white/60 border border-white/5 rounded-md whitespace-nowrap"
              >
                {b.name}
              </span>
            ))
          ) : (
            <span className="px-2 py-0.5 text-[10px] bg-white/5 text-white/20 border border-white/5 rounded-md whitespace-nowrap italic">
              Unassigned
            </span>
          )}
        </div>
      ),
    },
    {
      header: "Phone",
      key: "phone",
      render: (student) => <span className="text-white/50">{student.phone}</span>,
    },
    {
      header: "Parent Phone",
      key: "parentPhone",
      render: (student) => <span className="text-white/50">{student.parentPhone}</span>,
    },
    {
      header: "",
      key: "actions",
      width: "80px",
      hideOnMobile: true,
      render: (student) => (
        <div className="flex items-center gap-1.5 justify-end">
          <button
            onClick={() => setEditingStudent(student)}
            title="Edit student"
            className="p-1.5 rounded-lg text-white/25 hover:text-white hover:bg-white/5 transition-all opacity-100 lg:opacity-0 lg:group-hover:opacity-100 cursor-pointer"
          >
            <Edit2 size={14} />
          </button>
          <button
            onClick={(e) => handleDeleteStudent(e, student.id)}
            disabled={isDeleting}
            title="Delete student"
            className="p-1.5 rounded-lg text-white/25 hover:text-red-400 hover:bg-red-500/10 transition-all opacity-100 lg:opacity-0 lg:group-hover:opacity-100 cursor-pointer"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  const renderStudentMobileCard = (student, rowIndex, onClick) => (
    <div
      key={student.id}
      onClick={onClick}
      className="p-5 bg-black-2 border border-white/5 rounded-xl space-y-3 shadow-sm hover:border-white/10 active:bg-white/[0.02] transition-all relative cursor-pointer pr-16"
    >
      <div>
        <span className="text-[10px] font-bold text-white/30 uppercase tracking-wider block mb-1">
          Name
        </span>
        <div className="text-sm font-bold text-white">{student.name}</div>
        <div className="text-xs text-white/35 mt-0.5">{student.email}</div>
      </div>

      <div className="grid grid-cols-2 gap-y-3 gap-x-2 pt-3 border-t border-white/5">
        <div>
          <span className="text-[10px] font-bold text-white/30 uppercase tracking-wider block mb-0.5">
            Standard
          </span>
          <span className="text-xs text-white/70">{student.standard || "N/A"}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-white/30 uppercase tracking-wider block mb-0.5">
            Batches
          </span>
          <div className="flex flex-wrap gap-1">
            {student.batches?.length > 0 ? (
              student.batches.map((b) => (
                <span
                  key={b.id}
                  className="px-1.5 py-0.5 text-[9px] font-bold bg-white/5 text-white/60 border border-white/5 rounded"
                >
                  {b.name}
                </span>
              ))
            ) : (
              <span className="text-[9px] text-white/20 italic">Unassigned</span>
            )}
          </div>
        </div>
        {student.phone && (
          <div className="col-span-2">
            <span className="text-[10px] font-bold text-white/30 uppercase tracking-wider block mb-0.5">
              Phone
            </span>
            <span className="text-xs text-white/70">{student.phone}</span>
          </div>
        )}
      </div>

      <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col items-center gap-1 shrink-0">
        <button
          onClick={(e) => {
            e.stopPropagation();
            setEditingStudent(student);
          }}
          className="p-2 rounded-lg text-white/30 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
        >
          <Edit2 size={14} />
        </button>
        <button
          onClick={(e) => handleDeleteStudent(e, student.id)}
          disabled={isDeleting}
          className="p-2 rounded-lg text-white/30 hover:text-red-400 hover:bg-red-500/10 transition-all cursor-pointer"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );

  const pendingColumns = [
    {
      header: "Requested By",
      key: "name",
      render: (req) => (
        <div>
          <div className="text-sm font-semibold text-white">{req.name}</div>
          <div className="text-xs text-white/35 font-medium mt-0.5">{req.email}</div>
        </div>
      ),
    },
    {
      header: "Requested Batch",
      key: "batchName",
      render: (req) => (
        <span className="px-2 py-0.5 text-[10px] font-bold bg-white/5 text-white/70 border border-white/5 rounded-md">
          {req.batchName || "N/A"}
        </span>
      ),
    },
    {
      header: "Standard",
      key: "standard",
      render: (req) => <span className="text-white/50">{req.standard}</span>,
    },
    {
      header: "Phone",
      key: "phone",
      render: (req) => <span className="text-white/50">{req.phone}</span>,
    },
    {
      header: "Parent Phone",
      key: "parentPhone",
      render: (req) => <span className="text-white/50">{req.parentPhone}</span>,
    },
    {
      header: "",
      key: "actions",
      width: "180px",
      render: (req) => (
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={() => rejectStudent(req.id)}
            disabled={isApproving || isRejecting}
            className="px-3 h-8 flex items-center gap-1.5 rounded-lg border border-red-500/10 text-red-400 hover:bg-red-500/5 text-xs font-semibold transition-colors cursor-pointer"
          >
            <XCircle size={13} /> Reject
          </button>
          <button
            onClick={() => approveStudent(req.id)}
            disabled={isApproving || isRejecting}
            className="px-3 h-8 flex items-center gap-1.5 rounded-lg bg-white text-black hover:bg-white/90 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Check size={13} /> Approve
          </button>
        </div>
      ),
    },
  ];

  const renderPendingMobileCard = (req, rowIndex, onClick) => (
    <div
      key={req.id}
      className="p-5 bg-black-2 border border-white/5 rounded-xl space-y-4 shadow-sm relative animate-fade-in"
    >
      <div className="flex justify-between items-start">
        <div>
          <div className="text-sm font-bold text-white">{req.name}</div>
          <div className="text-xs text-white/35 mt-0.5">{req.email}</div>
        </div>
        <span className="px-2 py-0.5 text-[10px] font-bold bg-white/5 text-white/70 border border-white/5 rounded-md">
          {req.batchName || "N/A"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs pt-3 border-t border-white/5">
        <div>
          <span className="text-[10px] font-bold text-white/30 uppercase tracking-wider block mb-0.5">
            Standard
          </span>
          <span className="text-white/70">{req.standard || "N/A"}</span>
        </div>
        {req.phone && (
          <div>
            <span className="text-[10px] font-bold text-white/30 uppercase tracking-wider block mb-0.5">
              Phone
            </span>
            <span className="text-white/70">{req.phone}</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 pt-3 border-t border-white/5">
        <button
          onClick={() => rejectStudent(req.id)}
          disabled={isApproving || isRejecting}
          className="flex-1 h-9 flex justify-center items-center gap-1.5 rounded-lg border border-red-500/10 text-red-400 hover:bg-red-500/5 text-xs font-semibold transition-colors cursor-pointer"
        >
          <XCircle size={13} /> Reject
        </button>
        <button
          onClick={() => approveStudent(req.id)}
          disabled={isApproving || isRejecting}
          className="flex-1 h-9 flex justify-center items-center gap-1.5 rounded-lg bg-white text-black hover:bg-white/90 text-xs font-semibold transition-colors cursor-pointer"
        >
          <Check size={13} /> Approve
        </button>
      </div>
    </div>
  );

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <PageHeader
        title="Students"
        description="Manage enrolled students, invite new students, and moderate incoming join requests."
        actions={
          <>
            <button
              onClick={() => setIsInviteModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-white border border-white/5 rounded-lg text-sm font-semibold transition-all cursor-pointer active:scale-[0.98]"
            >
              <LinkIcon size={14} />
              <span className="hidden sm:inline">Invite Link</span>
            </button>
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-white/90 text-black rounded-lg text-sm font-bold transition-all cursor-pointer active:scale-[0.98]"
            >
              <UserPlus size={14} />
              <span className="hidden sm:inline">Add Student</span>
              <span className="sm:hidden">Add</span>
            </button>
          </>
        }
      />

      {/* Pill Styled Navigation Tabs */}
      <div className="flex gap-2 p-1 bg-white/5 border border-white/5 rounded-lg w-fit mb-6">
        <button
          onClick={() => setActiveTab("active")}
          className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
            activeTab === "active"
              ? "bg-white text-black shadow-sm"
              : "text-white/40 hover:text-white"
          }`}
        >
          Active Students
        </button>
        <button
          onClick={() => setActiveTab("pending")}
          className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "pending"
              ? "bg-white text-black shadow-sm"
              : "text-white/40 hover:text-white"
          }`}
        >
          <span>Pending Requests</span>
          {pendingStudents.length > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === "pending"
                  ? "bg-black text-white"
                  : "bg-accent-400/10 text-accent-400 border border-accent-400/10"
              }`}
            >
              {pendingStudents.length}
            </span>
          )}
        </button>
      </div>

      {activeTab === "active" && (
        <div className="space-y-4">
          {/* Filters */}
          <FilterBar>
            <FilterBar.Search
              id="student-search"
              placeholder="Search by name, email or standard…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              label="Search Students"
            />
            {searchInput && (
              <FilterBar.Clear
                onClick={() => {
                  setSearchInput("");
                  setPage(1);
                }}
                label="Clear Filters"
              />
            )}
          </FilterBar>

          {/* Results Summary Info Bar */}
          {!isLoadingActive && total > 0 && (
            <div className="px-5 py-2.5 border border-white/5 bg-white/[0.01] rounded-xl flex items-center justify-between text-xs text-white/35 font-medium">
              <span>
                {debouncedSearch
                  ? `${total} result${total !== 1 ? "s" : ""} for "${debouncedSearch}"`
                  : `${total} student${total !== 1 ? "s" : ""}`}
              </span>
              {totalPages > 1 && (
                <span>
                  Page {page} of {totalPages}
                </span>
              )}
            </div>
          )}

          {/* Data Table Primitive */}
          <DataTable
            columns={activeColumns}
            data={students}
            isLoading={isLoadingActive}
            onRowClick={(student) => setSelectedStudent({ id: student.id, name: student.name })}
            renderMobileCard={renderStudentMobileCard}
            emptyState={
              debouncedSearch ? (
                <EmptyState
                  icon={Search}
                  title="No students found"
                  description={`No active students match the search term "${debouncedSearch}".`}
                  action={
                    <button
                      onClick={() => {
                        setSearchInput("");
                        setPage(1);
                      }}
                      className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg text-sm font-semibold transition-colors cursor-pointer"
                    >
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
                    <button
                      onClick={() => setIsModalOpen(true)}
                      className="px-4 py-2 bg-white hover:bg-white/90 text-black rounded-lg text-sm font-bold transition-all flex items-center gap-2 mx-auto cursor-pointer"
                    >
                      <UserPlus size={16} /> Add First Student
                    </button>
                  }
                />
              )
            }
          />

          {/* Pagination Controls */}
          {!isLoadingActive && totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3 border border-white/5 bg-black-2 rounded-xl">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white/50 hover:text-white hover:bg-white/5 rounded-lg disabled:opacity-40 transition-colors cursor-pointer"
              >
                <ChevronLeft size={14} />
                Previous
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let p =
                    totalPages <= 5
                      ? i + 1
                      : page <= 3
                      ? i + 1
                      : page >= totalPages - 2
                      ? totalPages - 4 + i
                      : page - 2 + i;
                  return (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`w-7 h-7 text-xs rounded-lg font-semibold transition-colors cursor-pointer ${
                        p === page
                          ? "bg-white text-black font-bold"
                          : "text-white/50 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white/50 hover:text-white hover:bg-white/5 rounded-lg disabled:opacity-40 transition-colors cursor-pointer"
              >
                Next
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === "pending" && (
        <div className="space-y-4">
          <FilterBar>
            <FilterBar.Select
              label="Filter by Batch"
              value={pendingBatchId}
              onChange={(e) => setPendingBatchId(e.target.value)}
              options={batches.map((b) => ({ value: b.id, label: b.name }))}
              placeholder="All Batches"
            />
          </FilterBar>

          <DataTable
            columns={pendingColumns}
            data={pendingStudents}
            isLoading={isLoadingPending}
            renderMobileCard={renderPendingMobileCard}
            emptyState={
              <EmptyState
                icon={Users}
                title="No pending requests"
                description="All join requests have been processed. Share the invite link with new students to join."
              />
            }
          />
        </div>
      )}

      {selectedStudent && (
        <StudentPerformancePanel
          studentId={selectedStudent.id}
          studentName={selectedStudent.name}
          onClose={() => setSelectedStudent(null)}
        />
      )}

      {isModalOpen && <AddStudentModal open={isModalOpen} onClose={() => setIsModalOpen(false)} />}

      {isInviteModalOpen && (
        <InviteLinkModal open={isInviteModalOpen} onClose={() => setIsInviteModalOpen(false)} />
      )}

      {editingStudent && (
        <EditStudentModal student={editingStudent} onClose={() => setEditingStudent(null)} />
      )}
    </div>
  );
}
