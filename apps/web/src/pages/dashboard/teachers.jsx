import React, { useState } from "react";
import { useTeachersQuery, useCreateTeacherMutation, useDeleteTeacherMutation } from "@/hooks/useTeachers";
import { UserPlus, UserCog, Edit2, Trash2 } from "lucide-react";
import { PageHeader, DataTable, EmptyState, Modal } from "@lincly/ui-kit";
import { EditTeacherModal } from "@/components/teachers/edit-teacher-modal";

export default function TeachersList() {
  const { data: teachers = [], isLoading } = useTeachersQuery();
  const { mutate: createTeacher, isPending } = useCreateTeacherMutation();
  const { mutate: deleteTeacher, isPending: isDeleting } = useDeleteTeacherMutation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [formData, setFormData] = useState({ name: "", email: "", phone: "" });

  const handleSubmit = (e) => {
    e.preventDefault();
    createTeacher(formData, {
      onSuccess: () => {
        setIsModalOpen(false);
        setFormData({ name: "", email: "", phone: "" });
      },
    });
  };

  const handleDeleteTeacher = (id, name) => {
    if (window.confirm(`Are you sure you want to permanently delete teacher "${name}"? This action cannot be undone.`)) {
      deleteTeacher(id);
    }
  };

  const columns = [
    {
      header: "Name",
      key: "name",
      render: (teacher) => (
        <div>
          <div className="text-sm font-semibold text-white">{teacher.name}</div>
          <div className="text-xs text-white/35 font-medium mt-0.5">{teacher.email}</div>
        </div>
      ),
    },
    {
      header: "Batches",
      key: "batches",
      render: (teacher) => (
        <div className="flex flex-wrap gap-1.5">
          {teacher.batches?.length > 0 ? (
            teacher.batches.map((b) => (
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
      render: (teacher) => <span className="text-white/50 text-sm font-medium">{teacher.phone}</span>,
    },
    {
      header: "",
      key: "actions",
      width: "80px",
      hideOnMobile: true,
      render: (teacher) => (
        <div className="flex items-center gap-1.5 justify-end">
          <button
            onClick={() => setSelectedTeacher(teacher)}
            title="Edit teacher"
            className="p-1.5 rounded-lg text-white/25 hover:text-white hover:bg-white/5 transition-all opacity-100 lg:opacity-0 lg:group-hover:opacity-100 cursor-pointer"
          >
            <Edit2 size={14} />
          </button>
          <button
            onClick={() => handleDeleteTeacher(teacher.id, teacher.name)}
            disabled={isDeleting}
            title="Delete teacher"
            className="p-1.5 rounded-lg text-white/25 hover:text-red-400 hover:bg-red-500/10 transition-all opacity-100 lg:opacity-0 lg:group-hover:opacity-100 disabled:opacity-50 cursor-pointer"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  const renderTeacherMobileCard = (teacher) => (
    <div
      key={teacher.id}
      className="p-5 bg-black-2 border border-white/5 rounded-xl space-y-3 shadow-sm relative pr-16 animate-fade-in"
    >
      <div>
        <span className="text-[10px] font-bold text-white/30 uppercase tracking-wider block mb-1">
          Name
        </span>
        <div className="text-sm font-bold text-white">{teacher.name}</div>
        <div className="text-xs text-white/35 mt-0.5">{teacher.email}</div>
      </div>

      <div className="grid grid-cols-2 gap-y-3 gap-x-2 pt-3 border-t border-white/5">
        <div>
          <span className="text-[10px] font-bold text-white/30 uppercase tracking-wider block mb-0.5">
            Phone
          </span>
          <span className="text-xs text-white/70">{teacher.phone || "N/A"}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-white/30 uppercase tracking-wider block mb-0.5">
            Batches
          </span>
          <div className="flex flex-wrap gap-1">
            {teacher.batches?.length > 0 ? (
              teacher.batches.map((b) => (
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
      </div>

      <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col items-center gap-1 shrink-0">
        <button
          onClick={() => setSelectedTeacher(teacher)}
          className="p-2 rounded-lg text-white/30 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
        >
          <Edit2 size={14} />
        </button>
        <button
          onClick={() => handleDeleteTeacher(teacher.id, teacher.name)}
          disabled={isDeleting}
          className="p-2 rounded-lg text-white/30 hover:text-red-400 hover:bg-red-500/10 transition-all cursor-pointer"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Teachers"
        description="Manage your institute's teaching faculty and assign them to active class batches."
        actions={
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-white/90 text-black rounded-lg text-sm font-bold transition-all cursor-pointer active:scale-[0.98]"
          >
            <UserPlus size={14} />
            <span className="hidden sm:inline">Add Teacher</span>
            <span className="sm:hidden">Add</span>
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={teachers}
        isLoading={isLoading}
        renderMobileCard={renderTeacherMobileCard}
        emptyState={
          <EmptyState
            icon={UserCog}
            title="No teachers yet"
            description="You haven't added any teachers to your institute yet. Add a teacher manually to start assigning them to batches."
            action={
              <button
                onClick={() => setIsModalOpen(true)}
                className="px-4 py-2 bg-white hover:bg-white/90 text-black rounded-lg text-sm font-bold transition-all flex items-center gap-2 mx-auto cursor-pointer"
              >
                <UserPlus size={16} /> Add First Teacher
              </button>
            }
          />
        }
      />

      <Modal open={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add New Teacher" size="sm">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">
              Full Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. John Doe"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-white outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm placeholder:text-white/20"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">
              Email Address
            </label>
            <input
              type="email"
              required
              placeholder="e.g. john@example.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-white outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm placeholder:text-white/20"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">
              Phone Number
            </label>
            <input
              type="tel"
              required
              placeholder="e.g. +91 98765 43210"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-white outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm placeholder:text-white/20"
            />
          </div>
          <div className="flex gap-3 mt-6 pt-2 border-t border-white/5">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="flex-1 h-10 rounded-lg border border-white/5 text-white/50 hover:text-white hover:bg-white/5 transition-all text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex-1 h-10 rounded-lg bg-white text-black font-semibold hover:bg-white/90 active:scale-[0.98] transition-all disabled:opacity-50 text-xs cursor-pointer"
            >
              {isPending ? "Adding..." : "Add Teacher"}
            </button>
          </div>
        </form>
      </Modal>

      {selectedTeacher && (
        <EditTeacherModal teacher={selectedTeacher} onClose={() => setSelectedTeacher(null)} />
      )}
    </div>
  );
}
