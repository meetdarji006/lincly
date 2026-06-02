import { useState } from "react";
import { createPortal } from "react-dom";
import { useTeachersQuery, useCreateTeacherMutation, useDeleteTeacherMutation } from "@/hooks/useTeachers";
import { UserPlus, Loader2, UserCog, Edit2, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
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

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">Teachers</h1>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-white/90 text-black rounded-lg text-sm font-medium transition-colors"
        >
          <UserPlus size={15} />
          <span className="hidden sm:inline">Add Teacher</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>

      {/* Desktop: Table | Mobile: Cards */}
      <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-32 w-full gap-3 text-white/30">
            <Loader2 className="h-10 w-10 animate-spin text-white/60" />
            <span className="text-sm font-medium text-white/40">Loading teachers…</span>
          </div>
        ) : teachers.length === 0 ? (
          <div className="p-8">
            <EmptyState 
              icon={UserCog}
              title="No teachers yet"
              description="You haven't added any teachers to your institute yet. Add a teacher manually to start assigning them to batches."
              action={
                <button onClick={() => setIsModalOpen(true)} className="px-4 py-2 bg-white hover:bg-white/90 text-black rounded-lg text-sm font-medium transition-colors flex items-center gap-2 mx-auto">
                  <UserPlus size={16} /> Add First Teacher
                </button>
              }
            />
          </div>
        ) : (
          <>
            <table className="w-full text-left border-collapse hidden sm:table">
              <thead>
                <tr className="border-b border-white/8 bg-white/[0.01]">
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Name</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Batches</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Phone</th>
                  <th className="px-5 py-3 w-8"></th>
                </tr>
              </thead>
              <tbody>
                {teachers.map((teacher) => (
                  <tr key={teacher.id} className="group border-b border-white/5 last:border-0 hover:bg-white/[0.015] transition-colors">
                    <td className="px-5 py-3.5 text-sm text-white font-medium">
                      <div>{teacher.name}</div>
                      <div className="text-xs text-white/35 font-normal mt-0.5">{teacher.email}</div>
                    </td>
                    <td className="px-5 py-3.5 text-sm">
                      <div className="flex flex-wrap gap-1.5">
                        {teacher.batches?.length > 0 ? (
                          teacher.batches.map(b => (
                            <span key={b.id} className="px-2 py-0.5 text-[10px] font-semibold bg-white/10 text-white/70 border border-white/10 rounded-md whitespace-nowrap">
                              {b.name}
                            </span>
                          ))
                        ) : (
                          <span className="px-2 py-0.5 text-[10px] bg-white/5 text-white/30 border border-white/5 rounded-md whitespace-nowrap italic">Unassigned</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-white/50">{teacher.phone}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setSelectedTeacher(teacher)}
                          title="Edit teacher"
                          className="p-1.5 rounded-lg text-white/20 hover:text-white hover:bg-white/5 transition-colors opacity-0 group-hover:opacity-100"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteTeacher(teacher.id, teacher.name)}
                          disabled={isDeleting}
                          title="Delete teacher"
                          className="p-1.5 rounded-lg text-white/20 hover:text-red-400 hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100 disabled:opacity-50"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile cards */}
            <div className="sm:hidden divide-y divide-white/5">
              {teachers.map((teacher) => (
                <div key={teacher.id} className="p-4">
                  <p className="text-sm font-medium text-white">{teacher.name}</p>
                  <p className="text-xs text-white/35 mb-2.5">{teacher.email}</p>
                  
                  <div className="flex flex-wrap gap-1.5 mb-2.5">
                    {teacher.batches?.length > 0 ? (
                      teacher.batches.map(b => (
                        <span key={b.id} className="px-2 py-0.5 text-[10px] font-semibold bg-white/10 text-white/70 border border-white/10 rounded-md">
                          {b.name}
                        </span>
                      ))
                    ) : (
                      <span className="px-2 py-0.5 text-[10px] bg-white/5 text-white/30 border border-white/5 rounded-md italic">Unassigned</span>
                    )}
                  </div>

                  <p className="text-xs text-white/50">{teacher.phone}</p>
                  
                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      onClick={() => setSelectedTeacher(teacher)}
                      className="p-2 rounded-lg text-white/30 hover:text-white hover:bg-white/5 transition-colors"
                    >
                      <Edit2 size={15} />
                    </button>
                    <button
                      onClick={() => handleDeleteTeacher(teacher.id, teacher.name)}
                      disabled={isDeleting}
                      className="p-2 rounded-lg text-white/30 hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {isModalOpen && createPortal(
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center z-[100] p-4">
          <div className="bg-[#0a0a0a] border border-white/8 rounded-2xl w-full sm:max-w-md p-6 animate-scale-in max-h-[90vh] overflow-y-auto relative z-[101]">
            <h2 className="text-lg font-semibold text-white mb-4">Add New Teacher</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-white/50 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. John Doe"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-white/50 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. john@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-white/50 mb-1">Phone Number</label>
                <input
                  type="tel"
                  required
                  placeholder="e.g. +91 98765 43210"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20"
                />
              </div>
              <div className="flex gap-3 mt-6 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 rounded-lg border border-white/8 text-white/50 hover:text-white hover:bg-white/5 transition-colors text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex-1 py-2.5 rounded-lg bg-white text-black font-medium hover:bg-white/90 transition-colors disabled:opacity-50 text-sm"
                >
                  {isPending ? "Adding..." : "Add Teacher"}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {selectedTeacher && (
        <EditTeacherModal
          teacher={selectedTeacher}
          onClose={() => setSelectedTeacher(null)}
        />
      )}
    </div>
  );
}
