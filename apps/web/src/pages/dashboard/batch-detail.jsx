import { useParams, useNavigate, useLocation, NavLink, Routes, Route, Navigate } from "react-router-dom";
import { useState, useMemo } from "react";
import {
  useBatchDetailQuery,
  useRemoveStudentMutation,
  useRemoveTeacherMutation,
} from "@/hooks/useBatches";
import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";
import { Skeleton } from "@lincly/ui-kit";
import {
  ArrowLeft,
  Users,
  UserCog,
  BookOpen,
  Calendar,
  Clock,
  TrendingUp,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  Library,
  Loader2
} from "lucide-react";

import CustomSelect from "@/components/ui/CustomSelect";

import { StudentsTab } from "@/components/batch-detail/students-tab";
import { TeachersTab } from "@/components/batch-detail/teachers-tab";
import { SubjectsTab } from "@/components/batch-detail/subjects-tab";
import { AttendanceTab } from "@/components/batch-detail/attendance-tab";
import { TestsTab } from "@/components/batch-detail/tests-tab";
import { AssignmentsTab } from "@/components/batch-detail/assignments-tab";
import { MaterialsTab } from "@/components/batch-detail/materials-tab";
import { AssignModal } from "@/components/batch-detail/assign-modal";
import { EditStudentModal } from "@/components/batch-detail/edit-student-modal";
import { AssignSubjectModal } from "@/components/batch-detail/assign-subject-modal";
import { EditBatchModal } from "@/components/batch-detail/edit-batch-modal";
import { CreateTestModal } from "@/components/batch-detail/create-test-modal";
import { TestMarksModal } from "@/components/batch-detail/test-marks-modal";
import { useRemoveSubjectMutation } from "@/hooks/useBatches";

const TABS = [
  { id: "students", label: "Students", icon: Users },
  { id: "teachers", label: "Teachers", icon: UserCog },
  { id: "subjects", label: "Subjects", icon: BookOpen },
  { id: "attendance", label: "Attendance", icon: ClipboardCheck },
  { id: "performance", label: "Performance", icon: TrendingUp },
  { id: "assignments", label: "Assignments", icon: FileText },
  { id: "materials", label: "Materials", icon: Library },
];

function isSameAttendanceMap(prev, next) {
  const prevKeys = Object.keys(prev);
  const nextKeys = Object.keys(next);
  if (prevKeys.length !== nextKeys.length) return false;

  for (const key of nextKeys) {
    if (prev[key] !== next[key]) return false;
  }

  return true;
}

export default function BatchDetail() {
  const { batchId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { data: batch, isLoading } = useBatchDetailQuery(batchId);
  const user = useAuthStore((s) => s.user);

  const activeTab = useMemo(() => {
    const parts = location.pathname.split("/");
    const lastPart = parts[parts.length - 1];
    return TABS.some(t => t.id === lastPart) ? lastPart : "students";
  }, [location.pathname]);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignType, setAssignType] = useState("students");
  const [studentToEdit, setStudentToEdit] = useState(null);
  const [isAssignSubjectModalOpen, setIsAssignSubjectModalOpen] = useState(false);
  const [isCreateTestModalOpen, setIsCreateTestModalOpen] = useState(false);
  const [marksModal, setMarksModal] = useState(null);
  const [isEditBatchModalOpen, setIsEditBatchModalOpen] = useState(false);

  const managedSubjectNames = useMemo(() => {
    const subs = batch?.subjects ?? [];
    if (!user) return new Set();
    if (user.role === ROLES.OWNER || user.role === ROLES.SUPER_ADMIN) {
      return new Set(subs.map((s) => (s.subjectName ?? "").trim().toLowerCase()).filter(Boolean));
    }
    const tid = user.teacherId;
    if (!tid) return new Set();
    return new Set(
      subs
        .filter((s) => String(s.teacher?.id ?? "") === String(tid))
        .map((s) => (s.subjectName ?? "").trim().toLowerCase())
        .filter(Boolean)
    );
  }, [batch?.subjects, user]);

  const subjectsForCreateModal = useMemo(() => {
    const subs = batch?.subjects ?? [];
    if (!user) return [];
    if (user.role === ROLES.OWNER || user.role === ROLES.SUPER_ADMIN) return subs;
    const tid = user.teacherId;
    if (!tid) return [];
    return subs.filter((s) => String(s.teacher?.id ?? "") === String(tid));
  }, [batch?.subjects, user]);

  const removeStudentMutation = useRemoveStudentMutation();
  const removeTeacherMutation = useRemoveTeacherMutation();
  const removeSubjectMutation = useRemoveSubjectMutation();

  const handleRemoveStudent = (studentId) => {
    if (confirm("Are you sure you want to remove this student from the batch?")) {
      removeStudentMutation.mutate({ batchId, studentId });
    }
  };

  const handleRemoveTeacher = (teacherId) => {
    if (confirm("Are you sure you want to remove this teacher from the batch?")) {
      removeTeacherMutation.mutate({ batchId, teacherId });
    }
  };

  const handleRemoveSubject = (subjectId) => {
    if (confirm("Are you sure you want to remove this subject?")) {
      removeSubjectMutation.mutate({ batchId, subjectId });
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6 animate-fade-in pb-12">
        {/* Header Skeleton */}
        <div className="mb-6 sm:mb-8 pb-4 border-b border-white/5 space-y-3">
          <div className="h-4 w-24 bg-white/5 rounded animate-pulse" />
          <div className="flex justify-between items-start">
            <Skeleton.Heading width="30%" />
            <Skeleton.Text width="80px" />
          </div>
          <div className="flex gap-4">
            <Skeleton.Text width="100px" />
            <Skeleton.Text width="120px" />
          </div>
        </div>
        {/* Tabs Skeleton */}
        <div className="bg-white/5 border border-white/5 rounded-lg p-1 mb-8 flex gap-1 overflow-x-auto">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="w-24 h-8 bg-white/5 rounded-md animate-pulse shrink-0" />
          ))}
        </div>
        {/* Body Skeleton */}
        <Skeleton.Card height={200} />
      </div>
    );
  }

  if (!batch) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <p className="text-white/40 text-lg font-medium">Batch not found</p>
        <button onClick={() => navigate("/dashboard/batches")} className="text-accent-400 hover:underline text-sm font-semibold">
          ← Back to Batches
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto animate-fade-in pb-12">
      {/* ── Header ── */}
      <div className="mb-6 sm:mb-8 pb-4 border-b border-white/5">
        <button
          onClick={() => navigate("/dashboard/batches")}
          className="flex items-center gap-2 text-xs font-semibold text-white/40 hover:text-white transition-colors mb-4 cursor-pointer w-fit"
        >
          <ArrowLeft size={14} />
          Back to Batches
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-0">
          <div className="flex items-center justify-between w-full sm:w-auto">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight truncate">{batch.name}</h1>
              <span
                className={`px-2 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wider border shrink-0 ${
                  batch.status === "active"
                    ? "bg-accent-400/5 text-accent-400 border-accent-400/10 shadow-[0_0_15px_rgba(62,207,142,0.05)]"
                    : "bg-white/5 text-white/45 border border-white/5"
                }`}
              >
                {batch.status}
              </span>
            </div>
            
            {/* Mobile Edit Button */}
            {(user?.role === ROLES.OWNER || user?.role === ROLES.SUPER_ADMIN) && (
              <button
                onClick={() => setIsEditBatchModalOpen(true)}
                className="sm:hidden flex items-center justify-center px-3 py-1.5 bg-white hover:bg-white/90 text-black rounded-lg text-xs font-bold transition-all cursor-pointer shadow-sm shrink-0 ml-3"
              >
                Edit
              </button>
            )}
          </div>

          {/* Desktop Edit Button */}
          {(user?.role === ROLES.OWNER || user?.role === ROLES.SUPER_ADMIN) && (
            <button
              onClick={() => setIsEditBatchModalOpen(true)}
              className="hidden sm:block px-4 py-1.5 bg-white hover:bg-white/90 text-black rounded-lg text-sm font-bold transition-all cursor-pointer shadow-sm shrink-0"
            >
              Edit Batch
            </button>
          )}
        </div>

        {/* Batch Details */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-6 mt-5 sm:mt-4 text-xs text-white/50 font-medium bg-white/[0.01] sm:bg-transparent p-3 sm:p-0 rounded-xl sm:rounded-none border border-white/5 sm:border-none">
          <span className="flex items-center gap-2">
            <BookOpen size={14} className="text-accent-400 shrink-0" />
            Standard: <strong className="text-white/80">{batch.standard}</strong>
          </span>
          <span className="flex items-center gap-2">
            <Calendar size={14} className="text-accent-400 shrink-0" />
            Schedule: <strong className="text-white/80">{batch.schedule || "No schedule"}</strong>
          </span>
          <span className="flex items-center gap-2">
            <Clock size={14} className="text-accent-400 shrink-0" />
            Created: <strong className="text-white/80">{new Date(batch.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</strong>
          </span>
        </div>
      </div>

      {/* ── Tabs Navigation ── */}
      {/* Mobile view select dropdown */}
      <div className="block sm:hidden mb-6">
        <CustomSelect
          value={activeTab}
          options={TABS.map((tab) => ({ value: tab.id, label: tab.label }))}
          onChange={(e) => navigate(`/dashboard/batches/${batchId}/${e.target.value}`, { replace: true })}
        />
      </div>

      {/* Desktop view capsule tabs */}
      <div
        className="hidden sm:flex bg-white/5 border border-white/5 rounded-lg p-1 mb-8 gap-1 overflow-x-auto select-none"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none", WebkitOverflowScrolling: "touch" }}
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.id}
              to={`/dashboard/batches/${batchId}/${tab.id}`}
              replace
              className={({ isActive }) =>
                `flex items-center gap-2 px-4 py-1.5 text-xs font-semibold whitespace-nowrap rounded-md transition-all shrink-0 cursor-pointer ${
                  isActive
                    ? "bg-white text-black shadow-sm"
                    : "text-white/40 hover:text-white"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={13} className={isActive ? "text-black" : "text-white/40"} />
                  <span>{tab.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>

      {/* ── Tab Content ── */}
      <div className="min-h-[30vh] sm:min-h-[40vh] pb-6">
        <Routes>
          <Route path="/" element={<Navigate to="students" replace />} />
          <Route path="students" element={<StudentsTab batch={batch} onAssign={() => { setAssignType("students"); setIsAssignModalOpen(true); }} onRemove={handleRemoveStudent} onEdit={setStudentToEdit} />} />
          <Route path="teachers" element={<TeachersTab batch={batch} onAssign={() => { setAssignType("teachers"); setIsAssignModalOpen(true); }} onRemove={handleRemoveTeacher} />} />
          <Route path="subjects" element={<SubjectsTab batch={batch} onAssign={() => setIsAssignSubjectModalOpen(true)} onRemove={handleRemoveSubject} />} />
          <Route path="attendance" element={<AttendanceTab batch={batch} />} />
          <Route path="performance" element={<TestsTab batchId={batchId} managedSubjectNames={managedSubjectNames} onAssign={() => setIsCreateTestModalOpen(true)} onManageMarks={(testId, readOnly) => setMarksModal({ testId, readOnly })} />} />
          <Route path="assignments" element={<AssignmentsTab batch={batch} managedSubjectNames={managedSubjectNames} assignableSubjects={subjectsForCreateModal} />} />
          <Route path="materials" element={<MaterialsTab batch={batch} />} />
        </Routes>
      </div>

      {/* ── Assign Modal ── */}
      {isAssignModalOpen && (
        <AssignModal
          type={assignType}
          batchId={batchId}
          batchStandard={batch.standard}
          existingStudentIds={batch.students?.map((s) => s.id) || []}
          existingTeacherIds={batch.teachers?.map((t) => t.id) || []}
          onClose={() => setIsAssignModalOpen(false)}
        />
      )}

      {isEditBatchModalOpen && (
        <EditBatchModal
          batch={batch}
          onClose={() => setIsEditBatchModalOpen(false)}
        />
      )}

      {studentToEdit && (
        <EditStudentModal
          student={studentToEdit}
          onClose={() => setStudentToEdit(null)}
        />
      )}

      {isAssignSubjectModalOpen && (
        <AssignSubjectModal
          batchId={batchId}
          onClose={() => setIsAssignSubjectModalOpen(false)}
        />
      )}

      {isCreateTestModalOpen && (
        <CreateTestModal
          batchId={batchId}
          batchSubjects={subjectsForCreateModal}
          onClose={() => setIsCreateTestModalOpen(false)}
        />
      )}

      {marksModal && (
        <TestMarksModal
          batchId={batchId}
          testId={marksModal.testId}
          readOnly={marksModal.readOnly}
          onClose={() => setMarksModal(null)}
        />
      )}

    </div>
  );
}
