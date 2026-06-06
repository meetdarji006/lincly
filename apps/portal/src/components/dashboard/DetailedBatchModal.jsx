import { useStudentOverviewQuery, useStudentLedgerQuery, useStudentTestPerformanceQuery, useStudentLeaderboardQuery } from "@/hooks/useDashboard";
import AttendanceHero from "./AttendanceHero";
import AttendancePulseCard from "./AttendancePulseCard";
import AttendanceLedgerCard from "./AttendanceLedgerCard";
import TestPerformanceCard from "./TestPerformanceCard";
import BatchLeaderboardCard from "./BatchLeaderboardCard";
import { Modal, Skeleton } from "@lincly/ui-kit";
import { AlertCircle } from "lucide-react";

export default function DetailedBatchModal({ batchId, onClose }) {
  const { data: overviewData, isLoading: loadingOverview, error } = useStudentOverviewQuery({ enabled: !!batchId });
  const { data: ledgerData, isLoading: loadingLedger } = useStudentLedgerQuery({ enabled: !!batchId });
  const { data: testPerfData, isLoading: loadingTestPerf } = useStudentTestPerformanceQuery({ enabled: !!batchId });
  const { data: leaderboardData, isLoading: loadingLeaderboard } = useStudentLeaderboardQuery({ enabled: !!batchId });

  const isLoading = loadingOverview || loadingLedger || loadingTestPerf || loadingLeaderboard;

  if (!batchId) return null;

  return (
    <Modal
      open={true}
      onClose={onClose}
      title="Detailed Batch Analysis"
      size="2xl"
    >
      {isLoading ? (
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 xl:grid-cols-4 auto-rows-max animate-pulse">
          <div className="md:col-span-1 xl:col-span-2">
            <Skeleton.Card height={180} />
          </div>

          <div className="md:col-span-1 xl:col-span-2">
            <Skeleton.Card height={180} />
          </div>

          <div className="md:col-span-2 xl:col-span-2 md:row-span-2">
            <Skeleton.Card height={380} />
          </div>

          <div className="md:col-span-1 xl:col-span-2">
            <Skeleton.Card height={180} />
          </div>

          <div className="md:col-span-1 xl:col-span-2">
            <Skeleton.Card height={180} />
          </div>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-full">
            <AlertCircle className="h-6 w-6 text-red-400" />
          </div>
          <div>
            <p className="text-red-400 font-semibold text-lg">Failed to load analysis</p>
            <p className="text-white/40 mt-1 text-sm font-light">Please try again later.</p>
          </div>
        </div>
      ) : overviewData ? (
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 xl:grid-cols-4 auto-rows-max">
          <div className="md:col-span-1 xl:col-span-2">
            <AttendanceHero data={overviewData.attendance} />
          </div>

          <div className="md:col-span-1 xl:col-span-2">
            <BatchLeaderboardCard data={leaderboardData?.leaderboard} />
          </div>

          <div className="md:col-span-2 xl:col-span-2 md:row-span-2">
            <AttendanceLedgerCard data={{ records: ledgerData?.ledger }} />
          </div>

          <div className="md:col-span-1 xl:col-span-2">
            <AttendancePulseCard
              thisMonth={overviewData.pulse?.currentMonth ?? 0}
              lastMonth={overviewData.pulse?.previousMonth ?? 0}
            />
          </div>

          <div className="md:col-span-1 xl:col-span-2">
            <TestPerformanceCard data={testPerfData?.testPerformance} />
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
