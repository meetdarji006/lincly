import { Activity, TrendingUp, TrendingDown, Info } from 'lucide-react';

export default function AttendancePulseCard({ thisMonth = 0, lastMonth = 0 }) {
    const diff = thisMonth - lastMonth;
    const isPositive = diff >= 0;

    return (
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-5 hover:bg-white/[0.035] hover:border-white/12 transition-all duration-200 h-full flex flex-col justify-between animate-scale-in">
            {/* Header Section */}
            <div className="mb-6 flex items-start justify-between">
                <div className="flex items-center">
                    {/* Icon Box */}
                    <div className="mr-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 border border-white/8">
                        <Activity className="h-4 w-4 text-white/50" />
                    </div>
                    <div>
                        <h3 className="text-base font-semibold text-white tracking-tight">Monthly Pulse</h3>
                        <p className="text-xs text-white/35">Performance Velocity</p>
                    </div>
                </div>

                {/* Trend Badge */}
                <div className={`flex items-center rounded-md border px-2.5 py-1 ${
                    isPositive 
                        ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                        : "bg-rose-500/10 border-rose-500/20 text-rose-400"
                }`}>
                    {isPositive ? (
                        <TrendingUp className="mr-1 h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                        <TrendingDown className="mr-1 h-3.5 w-3.5 text-rose-400" />
                    )}
                    <span className="text-xs font-semibold tabular-nums">{isPositive ? '+' : '-'}{Math.abs(diff)}%</span>
                </div>
            </div>

            {/* Comparison Area */}
            <div className="mb-4 rounded-xl border border-white/8 bg-white/[0.01] p-4 space-y-4">
                <PerformanceBar
                    label="Current Month"
                    value={thisMonth}
                    isMain={true}
                />
                <PerformanceBar
                    label="Previous Month"
                    value={lastMonth}
                    isMain={false}
                />
            </div>

            {/* Footer Insight */}
            <div className="flex items-center text-xs text-white/35">
                <Info className="mr-2 h-4 w-4 text-white/40" />
                <p>
                    You are performing{' '}
                    <span className="font-semibold text-white">
                        {isPositive ? "better" : "worse"}
                    </span>{' '}
                    than last month.
                </p>
            </div>
        </div>
    );
}

function PerformanceBar({ label, value, isMain }) {
    const isGood = value >= 80;
    const isWarning = value >= 50 && value < 80;
    const colorClass = isMain 
        ? (isGood ? 'bg-gradient-to-r from-emerald-500 to-teal-400' : isWarning ? 'bg-gradient-to-r from-amber-500 to-orange-400' : 'bg-gradient-to-r from-rose-500 to-red-400')
        : 'bg-white/30';
    const textClass = isMain
        ? (isGood ? 'text-emerald-400' : isWarning ? 'text-amber-400' : 'text-rose-400')
        : 'text-white/50';

    return (
        <div>
            <div className="mb-1.5 flex items-end justify-between">
                <span className={`text-[10px] uppercase tracking-wider font-semibold ${isMain ? 'text-white/80' : 'text-white/35'}`}>
                    {label}
                </span>
                <span className={`text-xs font-semibold tabular-nums ${isMain ? textClass : 'text-white/50'}`}>
                    {value}%
                </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/5">
                <div
                    className={`h-full rounded-full transition-all duration-1000 ease-out ${colorClass}`}
                    style={{
                        width: `${value}%`,
                    }}
                />
            </div>
        </div>
    );
}
