import { useState } from "react";
import { BookOpen, Plus, Trash2, Edit2, UserCog } from "lucide-react";
import { format } from "date-fns";
import { AssignSubjectModal } from "./assign-subject-modal";

export function SubjectsTab({ batch, onAssign, onRemove }) {
  const [editSubject, setEditSubject] = useState(null);
  const subjects = batch.subjects || [];

  return (
    <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden shadow-lg backdrop-blur">
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/5 bg-white/[0.01]">
        <div className="flex items-center gap-2 sm:gap-3">
          <BookOpen size={18} className="text-accent-400" />
          <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">Subjects</h2>
          <span className="px-2.5 py-0.5 bg-white/5 border border-white/5 text-white/50 text-xs rounded-full font-semibold">
            {subjects.length}
          </span>
        </div>
        <button
          onClick={onAssign}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold text-accent-400 hover:text-white bg-accent-400/10 hover:bg-accent-500 border border-accent-400/20 hover:border-accent-400 rounded-lg transition-all duration-200 cursor-pointer shadow-soft"
        >
          <Plus size={14} />
          <span className="hidden sm:inline">Add Subject</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>

      {subjects.length === 0 ? (
        <div className="px-5 py-12 text-center text-sm text-white/35 flex flex-col items-center">
          <div className="w-12 h-12 bg-white/5 border border-white/5 rounded-full flex items-center justify-center mb-3">
            <BookOpen size={20} className="text-white/40" />
          </div>
          <p className="font-medium">No subjects assigned to this batch yet.</p>
          <button onClick={onAssign} className="mt-3 text-accent-400 text-sm hover:underline font-semibold cursor-pointer">
            Assign your first subject
          </button>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="overflow-x-auto hidden sm:block">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.01]">
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">Subject Name</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">Assigned Teacher</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">Assigned Date</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((sub) => (
                  <tr key={sub.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.01] transition-colors group">
                    <td className="px-5 py-3.5 text-sm text-white font-semibold">{sub.subjectName}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-6 h-6 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
                          <UserCog size={12} />
                        </div>
                        <div>
                          <p className="text-sm text-white font-semibold">{sub.teacher?.name}</p>
                          <p className="text-[11px] text-white/40 mt-0.5">{sub.teacher?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-white/55">
                      {sub.assignedAt ? format(new Date(sub.assignedAt), "MMM d, yyyy") : "—"}
                    </td>
                    <td className="px-5 py-3.5 text-sm text-right">
                      <div className="flex items-center justify-end gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => setEditSubject(sub)}
                          className="text-white/40 hover:text-white p-1.5 hover:bg-white/5 rounded-lg border border-transparent hover:border-white/10 transition-all duration-200 cursor-pointer"
                          title="Edit subject"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button 
                          onClick={() => onRemove(sub.id)}
                          className="text-rose-400/60 hover:text-rose-400 p-1.5 hover:bg-rose-500/10 rounded-lg border border-transparent hover:border-rose-500/10 transition-all duration-200 cursor-pointer"
                          title="Remove subject"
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
            {subjects.map((sub) => (
              <div key={sub.id} className="p-4 relative hover:bg-white/[0.01] transition-all">
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-sm font-semibold text-white pr-16">{sub.subjectName}</p>
                </div>
                
                <div className="flex items-center gap-2.5 mt-2 bg-white/5 border border-white/5 p-2.5 rounded-xl">
                  <div className="w-6 h-6 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
                    <UserCog size={12} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-white font-semibold truncate">{sub.teacher?.name}</p>
                    <p className="text-[10px] text-white/40 truncate mt-0.5">{sub.teacher?.email}</p>
                  </div>
                </div>
                
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <button 
                    onClick={() => setEditSubject(sub)}
                    className="text-white/40 hover:text-white p-1.5 bg-white/5 border border-white/10 hover:border-white/20 rounded-lg cursor-pointer transition-all"
                    aria-label="Edit subject"
                  >
                    <Edit2 size={13} />
                  </button>
                  <button 
                    onClick={() => onRemove(sub.id)}
                    className="text-rose-400/60 hover:text-rose-400 p-1.5 bg-white/5 border border-white/10 hover:border-rose-500/10 rounded-lg cursor-pointer transition-all"
                    aria-label="Remove subject"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {editSubject && (
        <AssignSubjectModal
          batchId={batch.id}
          editData={editSubject}
          onClose={() => setEditSubject(null)}
        />
      )}
    </div>
  );
}
