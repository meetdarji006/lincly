import { Users, TrendingUp, CheckCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function OwnerBatchAnalysis({ analysis = [] }) {
  const navigate = useNavigate();

  if (analysis.length === 0) {
    return (
      <div className="col-span-full p-12 text-center bg-black-2 border border-white/5 rounded-xl">
        <p className="text-white/35 text-sm font-medium">No active batches found.</p>
      </div>
    );
  }

  // Get status color for progress bars and text
  const getStatusColorClass = (val) => {
    if (val >= 75) return "bg-accent-400"; // Sea green
    if (val >= 50) return "bg-amber-400";  // Amber
    return "bg-red-500";                  // Red
  };

  const getStatusTextColorClass = (val) => {
    if (val >= 75) return "text-accent-400";
    if (val >= 50) return "text-amber-400";
    return "text-red-400";
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mt-6">
      {analysis.map((batch) => (
        <div
          onClick={() => navigate(`/dashboard/batches/${batch.batchId}/analysis`)}
          key={batch.batchId}
          className="bg-black-2 border border-white/5 rounded-xl p-5 hover:bg-white/[0.01] hover:border-white/10 active:scale-[0.99] transition-all flex flex-col group cursor-pointer shadow-sm"
        >
          {/* Card Header */}
          <div className="mb-4 pb-3 border-b border-white/5">
            <h3 className="text-sm font-bold text-white truncate group-hover:text-accent-400 transition-colors">
              {batch.batchName}
            </h3>
            <p className="text-[11px] text-white/35 font-semibold mt-0.5 uppercase tracking-wider">
              Std: {batch.standard}
            </p>
          </div>

          {/* Card Body */}
          <div className="space-y-4 flex-1">
            {/* Student Count */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-white/40">
                <Users size={14} strokeWidth={1.8} />
                <span className="text-xs font-semibold uppercase tracking-wider">Students</span>
              </div>
              <span className="text-xs font-bold text-white">{batch.totalStudents}</span>
            </div>

            {/* Attendance Progress */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-white/40">
                  <CheckCircle size={14} strokeWidth={1.8} />
                  <span className="font-semibold uppercase tracking-wider">Attendance</span>
                </div>
                <span className={`font-bold ${getStatusTextColorClass(batch.avgAttendance)}`}>
                  {batch.avgAttendance}%
                </span>
              </div>
              <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${getStatusColorClass(
                    batch.avgAttendance
                  )}`}
                  style={{ width: `${Math.min(batch.avgAttendance, 100)}%` }}
                />
              </div>
            </div>

            {/* Test Score Progress */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-white/40">
                  <TrendingUp size={14} strokeWidth={1.8} />
                  <span className="font-semibold uppercase tracking-wider">Avg Score</span>
                </div>
                <span className={`font-bold ${getStatusTextColorClass(batch.avgTestScore)}`}>
                  {batch.avgTestScore}%
                </span>
              </div>
              <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${getStatusColorClass(
                    batch.avgTestScore
                  )}`}
                  style={{ width: `${Math.min(batch.avgTestScore, 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
