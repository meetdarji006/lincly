import { useMemo } from 'react';
import { GraduationCap } from 'lucide-react';

const SIZE = 220;
const STROKE_WIDTH = 14;
const RADIUS = (SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = RADIUS * 2 * Math.PI;

export default function AttendanceHero({ data }) {
    const dateObj = new Date();
    const formattedDate = dateObj.toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric'
    });

    const { totalDays, halfDays, presentDays, absentDays, percentage } = useMemo(() => {
        let total = 0;
        let present = 0;
        let absent = 0;
        let half = 0;

        if (data) {
            Object.values(data).forEach(month => {
                if (month?.stats) {
                    total += Number(month.stats.TOTAL || 0);
                    present += Number(month.stats.PRESENT || 0);
                    absent += Number(month.stats.ABSENT || 0);
                    half += Number(month.stats.LATE || 0);
                }
            });
        }

        const percentageVal = total > 0 ? (present / total) * 100 : 0;
        return {
            totalDays: total,
            presentDays: present,
            absentDays: absent,
            halfDays: half,
            percentage: percentageVal.toFixed(0)
        };
    }, [data]);

    const percentNum = Number(percentage) || 0;
    const isGood = percentNum >= 80;
    const isWarning = percentNum >= 50 && percentNum < 80;

    const themeColor = isGood ? '#10b981' : isWarning ? '#f59e0b' : '#f43f5e';
    const themeText = isGood ? 'text-emerald-400' : isWarning ? 'text-amber-400' : 'text-rose-400';
    const progressOffset = CIRCUMFERENCE * (1 - (percentNum) / 100);

    return (
        <div className="relative overflow-hidden rounded-2xl border border-white/8 bg-white/[0.02] p-6 hover:bg-white/[0.035] hover:border-white/12 transition-all duration-200 h-full flex flex-col justify-between animate-scale-in">
            {/* Header */}
            <div className="relative z-10 mb-8 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 border border-white/8">
                        <GraduationCap className="h-4 w-4 text-white/50" />
                    </div>
                    <div>
                        <p className="text-[10px] font-semibold uppercase leading-none text-white/35 tracking-wider">
                            Academic Year
                        </p>
                        <h2 className="text-base font-semibold text-white tracking-tight mt-1">Attendance</h2>
                    </div>
                </div>
                <div className="rounded-md border border-white/8 bg-white/5 px-2.5 py-1">
                    <span className="text-xs font-semibold text-white/70 tracking-wide">{formattedDate}</span>
                </div>
            </div>

            {/* Main Visual: Ring */}
            <div className="relative z-10 mb-8 flex items-center justify-center">
                <div style={{ width: SIZE, height: SIZE }} className="relative flex items-center justify-center">
                    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="-rotate-90 transform">
                        <defs>
                            <linearGradient id="grad" x1="0" y1="0" x2="1" y2="0">
                                <stop offset="0%" stopColor={themeColor} stopOpacity="0.3" />
                                <stop offset="100%" stopColor={themeColor} stopOpacity="1" />
                            </linearGradient>
                        </defs>

                        {/* Background Track */}
                        <circle
                            cx={SIZE / 2}
                            cy={SIZE / 2}
                            r={RADIUS}
                            fill="none"
                            stroke="rgba(255,255,255,0.02)"
                            strokeWidth={STROKE_WIDTH}
                        />

                        {/* Progress Line */}
                        <circle
                            cx={SIZE / 2}
                            cy={SIZE / 2}
                            r={RADIUS}
                            fill="none"
                            stroke="url(#grad)"
                            strokeWidth={STROKE_WIDTH}
                            strokeDasharray={CIRCUMFERENCE}
                            strokeDashoffset={progressOffset}
                            strokeLinecap="round"
                            className="transition-all duration-1000 ease-out"
                        />
                    </svg>

                    {/* Center Text */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className={`text-4xl font-bold tabular-nums tracking-tight ${themeText}`}>{percentage}%</span>
                        <span className="text-[10px] font-semibold uppercase text-white/30 tracking-widest mt-1">Overall</span>
                    </div>
                </div>
            </div>

            {/* Footer Stats */}
            <div className="relative z-10 flex justify-between rounded-xl border border-white/8 bg-white/[0.01] p-3.5">
                <div className="flex flex-1 flex-col items-center border-r border-white/5">
                    <span className="mb-1 text-[10px] font-medium uppercase text-white/35 tracking-wider">Total</span>
                    <span className="text-base font-semibold text-white tabular-nums">{totalDays}</span>
                </div>
                <div className="flex flex-1 flex-col items-center border-r border-white/5">
                    <span className="mb-1 text-[10px] font-medium uppercase text-emerald-500/60 tracking-wider">Present</span>
                    <span className="text-base font-semibold text-emerald-400 tabular-nums">{presentDays}</span>
                </div>
                <div className="flex flex-1 flex-col items-center">
                    <span className="mb-1 text-[10px] font-medium uppercase text-rose-500/60 tracking-wider">Absent</span>
                    <span className="text-base font-semibold text-rose-400/80 tabular-nums">{absentDays}</span>
                </div>
            </div>
        </div>
    );
}
