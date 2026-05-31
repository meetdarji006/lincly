import { X, Loader2 } from "lucide-react";
import { useBatchOverviewQuery, useBatchAttendanceQuery } from "@/hooks/useDashboard";
import { useEffect } from "react";

export default function DetailedBatchModal({ batchId, onClose }) {
  const { data: overviewData, isLoading: loadingOverview, error } = useBatchOverviewQuery(batchId);
  const { data: attendanceData, isLoading: loadingAttendance } = useBatchAttendanceQuery(batchId);

  const isLoading = loadingOverview || loadingAttendance;

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (!batchId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-surface border border-border rounded-[var(--radius-xl)] shadow-2xl w-full max-w-7xl max-h-[90vh] flex flex-col overflow-hidden animate-scale-in">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-border bg-surface-elevated">
          <h2 className="text-xl sm:text-2xl font-bold text-text-primary">Detailed Batch Analysis</h2>
          <button 
            onClick={onClose}
            className="p-2 rounded-full hover:bg-surface-hover text-text-secondary hover:text-text-primary transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-surface">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-32 gap-4">
              <Loader2 className="h-10 w-10 animate-spin text-accent-500" />
              <p className="text-text-secondary font-medium">Crunching the numbers...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-32 gap-4 text-center">
              <div className="p-4 bg-error/10 rounded-full">
                <X className="h-8 w-8 text-error" />
              </div>
              <div>
                <p className="text-error font-semibold text-lg">Failed to load analysis</p>
                <p className="text-text-muted mt-1">Please try again later.</p>
              </div>
            </div>
          ) : overviewData ? (
            <div className="p-8 text-center">
              <h3 className="text-xl font-semibold text-text-primary mb-2">{overviewData.standard}</h3>
              <p className="text-text-secondary">{overviewData.totalStudents} students, {overviewData.subjects?.length} subjects</p>
              {attendanceData && (
                <p className="text-text-secondary mt-2">Attendance: {attendanceData.overallPct}%</p>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
