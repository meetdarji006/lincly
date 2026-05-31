import { Users, UserCog, ClipboardCheck, Trophy } from "lucide-react";

export function OverviewTab({ batch }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard icon={<Users size={18} />} label="Students" value={batch.students?.length || 0} color="accent" />
        <StatCard icon={<UserCog size={18} />} label="Teachers" value={batch.teachers?.length || 0} color="info" />
        <StatCard icon={<ClipboardCheck size={18} />} label="Attendance" value="—" color="warning" subtitle="Coming soon" />
        <StatCard icon={<Trophy size={18} />} label="Avg. Score" value="—" color="success" subtitle="Coming soon" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden shadow-lg backdrop-blur hover:bg-white/[0.03] transition-all duration-300">
          <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Users size={16} className="text-accent-400" /> Recent Students
            </h3>
            <span className="text-xs text-white/40 font-semibold">{batch.students?.length || 0} total</span>
          </div>
          {batch.students?.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-white/35">No students assigned yet.</div>
          ) : (
            <div className="divide-y divide-white/5">
              {batch.students.slice(0, 5).map((s) => (
                <div key={s.id} className="px-5 py-3.5 flex items-center justify-between hover:bg-white/[0.01] transition-all">
                  <div className="min-w-0 flex-1 mr-3">
                    <p className="text-sm font-semibold text-white truncate">{s.name}</p>
                    <p className="text-xs text-white/40 truncate mt-0.5">{s.email}</p>
                  </div>
                  <span className="text-[11px] text-white/70 bg-white/5 border border-white/5 px-2.5 py-0.5 rounded-full shrink-0 font-medium">Std: {s.standard}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden shadow-lg backdrop-blur hover:bg-white/[0.03] transition-all duration-300">
          <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <UserCog size={16} className="text-blue-400" /> Teachers
            </h3>
            <span className="text-xs text-white/40 font-semibold">{batch.teachers?.length || 0} total</span>
          </div>
          {batch.teachers?.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-white/35">No teachers assigned yet.</div>
          ) : (
            <div className="divide-y divide-white/5">
              {batch.teachers.slice(0, 5).map((t) => (
                <div key={t.id} className="px-5 py-3.5 flex items-center justify-between hover:bg-white/[0.01] transition-all">
                  <div className="min-w-0 flex-1 mr-3">
                    <p className="text-sm font-semibold text-white truncate">{t.name}</p>
                    <p className="text-xs text-white/40 truncate mt-0.5">{t.email}</p>
                  </div>
                  <span className="text-[11px] text-white/50 shrink-0 font-medium">{t.phone}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color, subtitle }) {
  const colorMap = {
    accent: "text-accent-400 bg-accent-400/10 border-accent-400/20 shadow-[0_0_20px_rgba(62,207,142,0.05)]",
    info: "text-blue-400 bg-blue-500/10 border-blue-500/20 shadow-[0_0_20px_rgba(96,165,250,0.05)]",
    warning: "text-amber-400 bg-amber-500/10 border-amber-500/20 shadow-[0_0_20px_rgba(245,158,11,0.05)]",
    success: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20 shadow-[0_0_20px_rgba(16,185,129,0.05)]",
  };

  return (
    <div className="bg-white/[0.02] border border-white/8 rounded-2xl p-4 sm:p-5 hover:bg-white/[0.04] hover:-translate-y-0.5 transition-all duration-300 shadow-md flex flex-col justify-between min-h-[110px] sm:min-h-[130px]">
      <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center border ${colorMap[color]}`}>
        {icon}
      </div>
      <div className="mt-3">
        <p className="text-xl sm:text-2xl font-bold text-white tracking-tight">{value}</p>
        <p className="text-[11px] sm:text-xs text-white/40 font-medium mt-0.5">{subtitle || label}</p>
      </div>
    </div>
  );
}
