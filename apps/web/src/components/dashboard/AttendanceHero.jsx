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

    const progressOffset = CIRCUMFERENCE * (1 - (Number(percentage) || 0) / 100);

    return (
        <div className="relative overflow-hidden rounded-[var(--radius-2xl)] gradient-accent-subtle p-6 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)] animate-scale-in h-full flex flex-col justify-between">
            {/* Decorative Background Blobs for Modern feel */}
            <div className="absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[var(--color-light-sea-green)] opacity-10 blur-3xl" />
            <div className="absolute -bottom-20 -left-10 h-52 w-52 rounded-full bg-[var(--color-dark-slate-gray)] opacity-40 blur-2xl" />

            {/* Header */}
            <div className="relative z-10 mb-8 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 backdrop-blur-md shadow-[var(--shadow-soft)]">
                        <GraduationCap className="h-5 w-5 text-white" />
                    </div>
                    <div>
                        <p className="text-[10px] font-bold uppercase leading-none text-[var(--color-accent-200)] tracking-wider">
                            Academic Year
                        </p>
                        <h2 className="text-lg font-bold text-white tracking-tight mt-0.5">Attendance</h2>
                    </div>
                </div>
                <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 backdrop-blur-sm">
                    <span className="text-xs font-bold text-white tracking-wide">{formattedDate}</span>
                </div>
            </div>

            {/* Main Visual: Glowing Ring */}
            <div className="relative z-10 mb-10 flex items-center justify-center">
                <div style={{ width: SIZE, height: SIZE }} className="relative flex items-center justify-center drop-shadow-[var(--shadow-glow)]">
                    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="-rotate-90 transform">
                        <defs>
                            <linearGradient id="grad" x1="0" y1="0" x2="1" y2="0">
                                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
                                <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
                            </linearGradient>
                        </defs>

                        {/* Background Track */}
                        <circle
                            cx={SIZE / 2}
                            cy={SIZE / 2}
                            r={RADIUS}
                            fill="none"
                            stroke="rgba(255,255,255,0.1)"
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
                        <span className="text-4xl font-bold text-white tabular-nums drop-shadow-md">{percentage}%</span>
                        <span className="text-[10px] font-bold uppercase text-white/60 tracking-widest mt-1">Overall</span>
                    </div>
                </div>
            </div>

            {/* Footer Stats (Glass Effect) */}
            <div className="relative z-10 flex justify-between rounded-[var(--radius-xl)] border border-white/5 bg-black/20 p-4 backdrop-blur-md shadow-[var(--shadow-soft)]">
                <div className="flex flex-1 flex-col items-center border-r border-white/10">
                    <span className="mb-1 text-[10px] font-bold uppercase text-white/50 tracking-wider">Total</span>
                    <span className="text-lg font-bold text-white tabular-nums">{totalDays}</span>
                </div>
                <div className="flex flex-1 flex-col items-center border-r border-white/10">
                    <span className="mb-1 text-[10px] font-bold uppercase text-[var(--color-success)] tracking-wider">Present</span>
                    <span className="text-lg font-bold text-white tabular-nums">{presentDays}</span>
                </div>
                <div className="flex flex-1 flex-col items-center border-r border-white/10">
                    <span className="mb-1 text-[10px] font-bold uppercase text-[var(--color-warning)] tracking-wider">Half</span>
                    <span className="text-lg font-bold text-white tabular-nums">{halfDays}</span>
                </div>
                <div className="flex flex-1 flex-col items-center">
                    <span className="mb-1 text-[10px] font-bold uppercase text-[var(--color-error)] tracking-wider">Absent</span>
                    <span className="text-lg font-bold text-white tabular-nums">{absentDays}</span>
                </div>
            </div>
        </div>
    );
}
    