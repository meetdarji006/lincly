import { useState } from "react";
import { UserCog, Plus, Edit2, Trash2 } from "lucide-react";
import { EditTeacherModal } from "@/components/teachers/edit-teacher-modal";

export function TeachersTab({ batch, onAssign, onRemove }) {
  const [editingTeacher, setEditingTeacher] = useState(null);

  return (
    <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden shadow-lg backdrop-blur">
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/5 bg-white/[0.01]">
        <div className="flex items-center gap-2 sm:gap-3">
          <UserCog size={18} className="text-blue-400" />
          <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">Teachers</h2>
          <span className="px-2.5 py-0.5 bg-white/5 border border-white/5 text-white/50 text-xs rounded-full font-semibold">
            {batch.teachers?.length || 0}
          </span>
        </div>
        <button
          onClick={onAssign}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold text-accent-400 hover:text-white bg-accent-400/10 hover:bg-accent-500 border border-accent-400/20 hover:border-accent-400 rounded-lg transition-all duration-200 cursor-pointer shadow-soft"
        >
          <Plus size={14} />
          <span className="hidden sm:inline">Add Teacher</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>
      {batch.teachers?.length === 0 ? (
        <div className="px-5 py-12 text-center text-sm text-white/35">No teachers assigned to this batch yet.</div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="overflow-x-auto hidden sm:block">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.01]">
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">Name</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">Email</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">Phone</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {batch.teachers.map((t) => (
                  <tr key={t.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.01] transition-colors group">
                    <td className="px-5 py-3.5 text-sm text-white font-semibold">{t.name}</td>
                    <td className="px-5 py-3.5 text-sm text-white/60 font-medium">{t.email}</td>
                    <td className="px-5 py-3.5 text-sm text-white/50">{t.phone}</td>
                    <td className="px-5 py-3.5 text-sm text-right">
                      <div className="flex items-center justify-end gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => setEditingTeacher(t)}
                          className="text-white/40 hover:text-accent-400 p-1.5 hover:bg-white/5 rounded-lg border border-transparent hover:border-white/5 transition-all duration-200 cursor-pointer"
                          title="Edit teacher"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button 
                          onClick={() => onRemove(t.id)}
                          className="text-rose-400/60 hover:text-rose-400 p-1.5 hover:bg-rose-500/10 rounded-lg border border-transparent hover:border-rose-500/10 transition-all duration-200 cursor-pointer"
                          title="Remove from batch"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="sm:hidden divide-y divide-white/5">
            {batch.teachers.map((t) => (
              <div key={t.id} className="p-4 relative hover:bg-white/[0.01] transition-all">
                <p className="text-sm font-semibold text-white pr-16">{t.name}</p>
                <p className="text-xs text-white/50 mt-0.5">{t.email}</p>
                <p className="text-xs text-white/40 mt-0.5">{t.phone}</p>
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <button 
                    onClick={() => setEditingTeacher(t)}
                    className="text-white/40 hover:text-accent-400 p-1.5 bg-white/5 border border-white/10 hover:border-white/20 rounded-lg cursor-pointer transition-all"
                    aria-label="Edit teacher"
                  >
                    <Edit2 size={13} />
                  </button>
                  <button 
                    onClick={() => onRemove(t.id)}
                    className="text-rose-400/60 hover:text-rose-400 p-1.5 bg-white/5 border border-white/10 hover:border-rose-500/10 rounded-lg cursor-pointer transition-all"
                    aria-label="Remove from batch"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {editingTeacher && (
        <EditTeacherModal
          teacher={editingTeacher}
          onClose={() => setEditingTeacher(null)}
        />
      )}
    </div>
  );
}
