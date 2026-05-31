import { useParams, useNavigate } from "react-router-dom";
import { useState, useMemo } from "react";
import {
  useBatchDetailQuery,
  useRemoveStudentMutation,
  useRemoveTeacherMutation,
} from "@/hooks/useBatches";
import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";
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
  const { data: batch, isLoading } = useBatchDetailQuery(batchId);
  const user = useAuthStore((s) => s.user);
  const [activeTab, setActiveTab] = useState("students");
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
      <div className="flex flex-col items-center justify-center py-32 w-full gap-3 text-white/30">
        <Loader2 className="h-10 w-10 animate-spin text-white/60" />
        <span className="text-sm font-medium text-white/40">Loading batch details...</span>
      </div>
    );
  }

  if (!batch) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <p className="text-text-muted text-lg">Batch not found</p>
        <button onClick={() => navigate("/dashboard/batches")} className="text-accent-400 hover:underline text-sm">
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
          className="flex items-center gap-2 text-sm text-white/40 hover:text-white transition-colors mb-4"
        >
          <ArrowLeft size={16} />
          Back to Batches
        </button>

        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              <h1 className="text-xl sm:text-3xl font-bold text-white tracking-tight">{batch.name}</h1>
              <span
                className={`px-3 py-0.5 sm:py-1 text-[11px] sm:text-xs font-semibold rounded-full uppercase tracking-wider ${
                  batch.status === "active"
                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.05)]"
                    : "bg-white/5 text-white/45 border border-white/5"
                }`}
              >
                {batch.status}
              </span>
            </div>
            {(user?.role === ROLES.OWNER || user?.role === ROLES.SUPER_ADMIN) && (
              <button
                onClick={() => setIsEditBatchModalOpen(true)}
                className="px-3.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-soft"
              >
                Edit Batch
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs sm:text-sm text-white/50">
            <span className="flex items-center gap-1.5">
              <BookOpen size={14} className="text-accent-400" />
              Standard: <strong className="text-white/80">{batch.standard}</strong>
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar size={14} className="text-accent-400" />
              Schedule: <strong className="text-white/80">{batch.schedule || "No schedule"}</strong>
            </span>
            <span className="flex items-center gap-1.5">
              <Clock size={14} className="text-accent-400" />
              Created: <strong className="text-white/80">{new Date(batch.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* ── Center Capsule Tabs Navigation ── */}
      <div
        className="bg-white/[0.02] border border-white/5 rounded-xl p-1 mb-8 flex gap-1 overflow-x-auto select-none"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none", WebkitOverflowScrolling: "touch" }}
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap border rounded-lg transition-all duration-200 shrink-0 cursor-pointer ${
                isActive
                  ? "bg-white/5 border-white/10 text-white shadow-soft"
                  : "bg-transparent border-transparent text-white/40 hover:text-white/70 hover:bg-white/[0.01]"
              }`}
            >
              <Icon size={14} className={isActive ? "text-accent-400" : "text-white/40"} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ── Tab Content ── */}
      <div className="min-h-[30vh] sm:min-h-[40vh] pb-6">
        {activeTab === "students" && <StudentsTab batch={batch} onAssign={() => { setAssignType("students"); setIsAssignModalOpen(true); }} onRemove={handleRemoveStudent} onEdit={setStudentToEdit} />}
        {activeTab === "teachers" && (
            <TeachersTab 
              batch={batch} 
              onAssign={() => { setAssignType("teachers"); setIsAssignModalOpen(true); }}
              onRemove={handleRemoveTeacher}
            />
          )}

          {activeTab === "subjects" && (
            <SubjectsTab 
              batch={batch} 
              onAssign={() => setIsAssignSubjectModalOpen(true)}
              onRemove={handleRemoveSubject}
            />
          )}

          {activeTab === "attendance" && <AttendanceTab batch={batch} />}
          
          {activeTab === "performance" && (
            <TestsTab
              batchId={batchId}
              managedSubjectNames={managedSubjectNames}
              onAssign={() => setIsCreateTestModalOpen(true)}
              onManageMarks={(testId, readOnly) => setMarksModal({ testId, readOnly })}
            />
          )}
          
          {activeTab === "assignments" && (
            <AssignmentsTab
              batch={batch}
              managedSubjectNames={managedSubjectNames}
              assignableSubjects={subjectsForCreateModal}
            />
          )}

          {activeTab === "materials" && <MaterialsTab batch={batch} />}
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
