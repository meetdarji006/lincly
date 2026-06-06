import { useMemo, useState } from "react";
import { CheckCircle2, XCircle, Clock, Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { useMonthlyAttendanceQuery } from "@/hooks/useAttendance";
import { Skeleton } from "@lincly/ui-kit";

const STATUS_THEME = {
  PRESENT: { bg: "bg-accent-400/10 border border-accent-400/20", text: "text-accent-400", dot: "bg-accent-400", iconColor: "text-accent-400", Icon: CheckCircle2 },
  ABSENT: { bg: "bg-rose-500/10 border border-rose-500/20", text: "text-rose-400", dot: "bg-rose-400", iconColor: "text-rose-400", Icon: XCircle },
  HALF_DAY: { bg: "bg-amber-500/10 border border-amber-500/20", text: "text-amber-400", dot: "bg-amber-400", iconColor: "text-amber-400", Icon: Clock },
  LATE: { bg: "bg-amber-500/10 border border-amber-500/20", text: "text-amber-400", dot: "bg-amber-400", iconColor: "text-amber-400", Icon: Clock },
  HOLIDAY: { bg: "bg-sky-500/10 border border-sky-500/20", text: "text-sky-400", dot: "bg-sky-400", iconColor: "text-sky-400", Icon: CalendarIcon },
  EXCUSED: { bg: "bg-sky-500/10 border border-sky-500/20", text: "text-sky-400", dot: "bg-sky-400", iconColor: "text-sky-400", Icon: CalendarIcon },
  DEFAULT: { bg: "bg-white/[0.02] border border-white/5", text: "text-white/35", dot: "bg-white/20", iconColor: "", Icon: null },
};

const WEEK_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const StatItem = ({ label, count, type }) => {
  const theme = STATUS_THEME[type] || STATUS_THEME.DEFAULT;
  const Icon = theme.Icon;
  return (
    <div className="flex-1 bg-white/[0.005] rounded-xl p-2.5 flex items-center mb-2 mx-1 border border-white/5 hover:bg-white/[0.02] transition-colors">
      <div className={`w-7 h-7 rounded-full flex items-center justify-center mr-2.5 shrink-0 ${theme.bg}`}>
        {Icon && <Icon className={`w-3.5 h-3.5 ${theme.iconColor}`} />}
      </div>
      <div>
        <div className="text-base font-bold text-white leading-tight">{count}</div>
        <div className="text-[9px] font-bold text-white/35 uppercase tracking-wide mt-0.5">{label}</div>
      </div>
    </div>
  );
};

function getStatusKey(status) {
  if (!status) return "DEFAULT";
  const normalized = status.toUpperCase();
  if (STATUS_THEME[normalized]) return normalized;
  return "DEFAULT";
}

export default function MonthlyCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date());

  const monthKey = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    return `${year}-${String(month + 1).padStart(2, "0")}`;
  }, [currentDate]);

  const { data: monthData, isLoading } = useMonthlyAttendanceQuery(monthKey);

  const availableMonths = useMemo(() => {
    return new Set(monthData?.availableMonths || []);
  }, [monthData?.availableMonths]);

  const { days, stats, monthLabel, yearLabel } = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const records = monthData?.records || [];

    const statusMap = {};
    records.forEach((record) => {
      const dateObj = new Date(record.date);
      const day = dateObj.getDate();
      statusMap[day] = record.status;
    });

    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const prevMonthDays = new Date(year, month, 0).getDate();
    const generatedDays = [];

    for (let i = firstDayOfMonth - 1; i >= 0; i--) {
      generatedDays.push({ day: prevMonthDays - i, status: "DEFAULT", isPadding: true });
    }

    for (let i = 1; i <= daysInMonth; i++) {
      const status = statusMap[i] || "DEFAULT";
      generatedDays.push({ day: i, status });
    }

    const dateLabel = new Date(year, month);
    const mLabel = dateLabel.toLocaleString("default", { month: "long" });
    const yLabel = dateLabel.getFullYear();

    const currentStats = {
      present: Number(monthData?.stats?.PRESENT || 0),
      absent: Number(monthData?.stats?.ABSENT || 0),
    };

    return { days: generatedDays, stats: currentStats, monthLabel: mLabel, yearLabel: yLabel };
  }, [currentDate, monthData]);

  const hasPrevData = useMemo(() => {
    if (availableMonths.size === 0) return false;
    const prevDate = new Date(currentDate);
    prevDate.setMonth(currentDate.getMonth() - 1);
    const key = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;
    return availableMonths.has(key);
  }, [currentDate, availableMonths]);

  const hasNextData = useMemo(() => {
    if (availableMonths.size === 0) return false;
    const nextDate = new Date(currentDate);
    nextDate.setMonth(currentDate.getMonth() + 1);
    const key = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, "0")}`;
    return availableMonths.has(key);
  }, [currentDate, availableMonths]);

  const changeMonth = (increment) => {
    if (increment === -1 && !hasPrevData) return;
    if (increment === 1 && !hasNextData) return;
    setCurrentDate((prev) => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + increment);
      return newDate;
    });
  };

  return (
    <div className="max-w-[380px] rounded-xl border border-white/5 bg-black-2 p-4 md:p-5 hover:border-white/10 hover:shadow-card-hover transition-all duration-300 shadow-sm animate-scale-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <div className="text-white/35 text-[10px] font-bold uppercase mb-0.5 tracking-wider">Attendance Log</div>
          <div className="flex items-center">
            <div className="text-xl font-bold text-white mr-1.5">{monthLabel}</div>
            <div className="text-xl font-medium text-white/40">{yearLabel}</div>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex gap-2">
          <button
            onClick={() => changeMonth(-1)}
            disabled={!hasPrevData}
            className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
              hasPrevData
                ? "bg-white/5 border border-white/5 text-white hover:bg-white/10"
                : "bg-white/[0.02] border border-white/5 text-white/20 cursor-not-allowed"
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => changeMonth(1)}
            disabled={!hasNextData}
            className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
              hasNextData
                ? "bg-white/5 border border-white/5 text-white hover:bg-white/10"
                : "bg-white/[0.02] border border-white/5 text-white/20 cursor-not-allowed"
            }`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4 animate-pulse">
          {/* Days Header Skeletons */}
          <div className="flex mb-2">
            {WEEK_DAYS.map((day, index) => (
              <div key={index} className="w-[14.28%] text-center">
                <Skeleton className="h-3 w-8 mx-auto rounded-md" />
              </div>
            ))}
          </div>
          {/* Calendar Grid Skeletons */}
          <div className="flex flex-wrap mb-6">
            {Array.from({ length: 28 }).map((_, index) => (
              <div key={index} className="w-[14.28%] p-1 aspect-square">
                <Skeleton className="w-full h-full rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Days Header */}
          <div className="flex mb-2">
            {WEEK_DAYS.map((day, index) => (
              <div key={index} className="w-[14.28%] text-center">
                <div className="text-[10px] font-bold text-white/35 uppercase tracking-wider">{day}</div>
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="flex flex-wrap mb-6">
            {days.map((item, index) => {
              const statusKey = getStatusKey(item.status);
              const theme = STATUS_THEME[statusKey];
              const isDefault = statusKey === "DEFAULT";

              const cellDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), item.day);
              const now = new Date();
              now.setHours(0, 0, 0, 0);
              cellDate.setHours(0, 0, 0, 0);

              const isFuture = cellDate.getTime() > now.getTime();
              const isPast = cellDate.getTime() < now.getTime();

              const isNoClass = isPast && isDefault && !item.isPadding;
              const showStyle = !isDefault && !isFuture && !item.isPadding;

              let textColor = "text-white/80";
              let bgColor = "bg-transparent border border-transparent";

              if (item.isPadding) {
                textColor = "text-white/10";
                bgColor = "bg-transparent border border-transparent";
              } else if (isFuture) {
                textColor = "text-white/30";
                bgColor = "bg-transparent border border-white/5";
              } else if (isNoClass) {
                textColor = "text-white/35";
                bgColor = "bg-white/[0.01] border border-white/5";
              } else if (!isDefault) {
                textColor = theme.text;
                bgColor = theme.bg;
              }

              return (
                <div key={index} className="w-[14.28%] p-1 aspect-square">
                  <div className={`relative w-full h-full rounded-xl flex items-center justify-center transition-all ${bgColor}`}>
                    <span className={`text-xs sm:text-sm font-bold ${textColor}`}>{item.day}</span>

                    {showStyle && <div className={`absolute bottom-1 w-1 h-1 rounded-full ${theme.dot}`} />}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="h-[1px] bg-white/5 w-full mb-6" />

          {/* Stats Summary */}
          <div>
            <div className="flex">
              <StatItem label="Present" count={stats.present} type="PRESENT" />
              <StatItem label="Absent" count={stats.absent} type="ABSENT" />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
