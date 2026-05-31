import { Users, TrendingUp, CheckCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function OwnerBatchAnalysis({ analysis = [] }) {
  const navigate = useNavigate();

  if (analysis.length === 0) {
    return (
      <div className="col-span-full p-8 text-center bg-white/[0.02] border border-white/8 rounded-2xl">
        <p className="text-white/35 text-sm">No active batches found.</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mt-6">
        {analysis.map((batch) => (
          <div 
            onClick={() => navigate(`/dashboard/batches/${batch.batchId}/analysis`)}
            key={batch.batchId} 
            className="bg-white/[0.02] border border-white/8 rounded-2xl p-5 hover:bg-white/[0.035] hover:border-white/12 active:bg-white/[0.05] transition-all flex flex-col group cursor-pointer"
          >
            <div className="mb-4">
              <h3 className="text-base font-semibold text-white truncate transition-colors">{batch.batchName}</h3>
              <p className="text-xs text-white/35 mt-0.5">Standard: {batch.standard}</p>
            </div>
            
            <div className="space-y-4 flex-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-white/50">
                  <Users size={15} className="text-white/35" />
                  <span className="text-sm font-medium">Students</span>
                </div>
                <span className="text-sm font-semibold text-white">{batch.totalStudents}</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-white/50">
                  <CheckCircle size={15} className="text-white/35" />
                  <span className="text-sm font-medium">Avg Attendance</span>
                </div>
                <span className={`text-sm font-semibold ${batch.avgAttendance >= 75 ? 'text-white' : batch.avgAttendance >= 50 ? 'text-white/70' : 'text-white/35'}`}>
                  {batch.avgAttendance}%
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-white/50">
                  <TrendingUp size={15} className="text-white/35" />
                  <span className="text-sm font-medium">Avg Test Score</span>
                </div>
                <span className={`text-sm font-semibold ${batch.avgTestScore >= 75 ? 'text-white' : batch.avgTestScore >= 50 ? 'text-white/70' : 'text-white/35'}`}>
                  {batch.avgTestScore}%
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
