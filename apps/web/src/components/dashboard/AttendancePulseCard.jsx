import { Activity, TrendingUp, TrendingDown, Info } from 'lucide-react';

export default function AttendancePulseCard({ thisMonth = 0, lastMonth = 0 }) {
    const diff = thisMonth - lastMonth;
    const isPositive = diff >= 0;

    return (
        <div className="rounded-[var(--radius-xl)] border border-border bg-surface-elevated/80 p-5 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)] animate-scale-in delay-100 h-full flex flex-col justify-between">
            {/* Header Section */}
            <div className="mb-6 flex items-start justify-between">
                <div className="flex items-center">
                    {/* Icon Box */}
                    <div className="mr-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-accent-900)] border border-[var(--color-accent-800)] shadow-[var(--shadow-soft)]">
                        <Activity className="h-5 w-5 text-[var(--color-light-sea-green)]" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-text-primary tracking-tight">Monthly Pulse</h3>
                        <p className="text-xs font-medium text-text-muted">Performance Velocity</p>
                    </div>
                </div>

                {/* Trend Badge */}
                <div className={`flex items-center rounded-full border px-3 py-1.5 backdrop-blur-sm ${
                    isPositive 
                        ? 'border-[var(--color-success)]/20 bg-[var(--color-success)]/10 text-[var(--color-success)]' 
                        : 'border-[var(--color-error)]/20 bg-[var(--color-error)]/10 text-[var(--color-error)]'
                }`}>
                    {isPositive ? (
                        <TrendingUp className="mr-1 h-3.5 w-3.5" />
                    ) : (
                        <TrendingDown className="mr-1 h-3.5 w-3.5" />
                    )}
                    <span className="text-xs font-bold">{Math.abs(diff)}%</span>
                </div>
            </div>

            {/* Comparison Area */}
            <div className="mb-4 rounded-[var(--radius-lg)] border border-border bg-surface-input/50 p-5 shadow-inner">
                <PerformanceBar
                    label="Current Month"
                    value={thisMonth}
                    color="var(--color-light-sea-green)"
                    isMain={true}
                />
                <PerformanceBar
                    label="Previous Month"
                    value={lastMonth}
                    color="var(--color-border-light)"
                    isMain={false}
                />
            </div>

            {/* Footer Insight */}
            <div className="flex items-center text-xs font-medium text-text-muted">
                <Info className="mr-2 h-4 w-4 text-text-secondary" />
                <p>
                    You are performing{' '}
                    <span className={isPositive ? "font-bold text-[var(--color-light-sea-green)]" : "font-bold text-[var(--color-error)]"}>
                        {isPositive ? "better" : "worse"}
                    </span>{' '}
                    than last month.
                </p>
            </div>
        </div>
    );
}

function PerformanceBar({ label, value, color, isMain }) {
    return (
        <div className={isMain ? "mb-5" : ""}>
            <div className="mb-2 flex items-end justify-between">
                <span className={`text-xs uppercase tracking-wider font-bold ${isMain ? 'text-text-primary' : 'text-text-secondary'}`}>
                    {label}
                </span>
                <span className={`text-sm font-bold tabular-nums ${isMain ? 'text-text-primary' : 'text-text-secondary'}`}>
                    {value}%
                </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-surface-secondary shadow-inner">
                <div
                    className="h-full rounded-full transition-all duration-1000 ease-out"
                    style={{
                        width: `${value}%`,
                        backgroundColor: color,
                        opacity: isMain ? 1 : 0.8
                    }}
                />
            </div>
        </div>
    );
}
