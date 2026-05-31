import { CheckCircle, XCircle, Clock, Calendar, Circle, List, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const getStatusTheme = (status) => {
    status = status.toUpperCase();
    switch (status) {
        case 'PRESENT': return { color: 'var(--color-success)', bg: 'color-mix(in srgb, var(--color-success) 10%, transparent)', icon: CheckCircle };
        case 'ABSENT': return { color: 'var(--color-error)', bg: 'color-mix(in srgb, var(--color-error) 10%, transparent)', icon: XCircle };
        case 'LATE':
        case 'HALF_DAY': return { color: 'var(--color-warning)', bg: 'color-mix(in srgb, var(--color-warning) 10%, transparent)', icon: Clock };
        case 'HOLIDAY': return { color: 'var(--color-info)', bg: 'color-mix(in srgb, var(--color-info) 10%, transparent)', icon: Calendar };
        default: return { color: 'var(--color-text-muted)', bg: 'var(--color-surface-secondary)', icon: Circle };
    }
};

const getMonthName = (month, type) => {
    const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];
    return type === 'short' ? monthNames[month - 1].slice(0, 3) : monthNames[month - 1];
}

const getDayName = (day, type) => {
    const dayNames = [
        "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"
    ];
    return type === 'short' ? dayNames[day].slice(0, 3) : dayNames[day];
}

function LedgerRow({ item, isLast }) {
    const theme = getStatusTheme(item.status);
    const Icon = theme.icon;

    return (
        <div className={`flex items-center py-4 ${!isLast ? 'border-b border-border-light' : ''}`}>
            {/* Date Box */}
            <div className="mr-4 flex h-12 w-12 flex-col items-center justify-center rounded-2xl border border-border bg-surface-secondary shadow-[var(--shadow-soft)]">
                <span className="text-lg font-bold leading-5 text-text-primary tabular-nums">
                    {item.date}
                </span>
                <span className="text-[9px] font-bold uppercase tracking-wide text-text-muted">
                    {item.month}
                </span>
            </div>

            {/* Context */}
            <div className="mr-2 flex-1">
                <p className="mb-0.5 text-sm font-bold text-text-primary">
                    {item.day}
                </p>
                <p className="text-[10px] font-medium text-text-muted">
                    09:00 AM - 05:00 PM
                </p>
            </div>

            {/* Status Chip */}
            <div
                className="flex items-center rounded-full border border-transparent px-3 py-1.5 backdrop-blur-sm"
                style={{ backgroundColor: theme.bg }}
            >
                <Icon size={14} color={theme.color} className="mr-1.5" />
                <span className="text-[10px] font-bold uppercase tracking-wide" style={{ color: theme.color }}>
                    {item.status}
                </span>
            </div>
        </div>
    );
}

export default function AttendanceLedgerCard({ data }) {
    const navigate = useNavigate();

    if (!data || !data.records || data.records.length === 0) {
        return (
            <div className="rounded-[var(--radius-xl)] border border-border bg-surface-elevated/80 p-5 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)] animate-scale-in delay-200">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex-1">
                        <span className="mb-1 block text-[10px] font-bold uppercase leading-none text-text-secondary">
                            Recent Logs
                        </span>
                        <h3 className="text-lg font-bold leading-tight text-text-primary tracking-tight">
                            Attendance History
                        </h3>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--color-accent-800)] bg-[var(--color-accent-900)] shadow-[var(--shadow-soft)]">
                        <List size={20} className="text-[var(--color-light-sea-green)]" />
                    </div>
                </div>
                <div className="flex items-center justify-center py-8">
                    <p className="text-text-muted text-sm font-medium">No attendance records found</p>
                </div>
            </div>
        );
    }

    const { records } = data;

    // Sort descending by raw date string to correctly order across multiple months
    const sortedRecords = [...records].sort((a, b) => new Date(b.date) - new Date(a.date));

    // Limit to max 7 rows
    const limitedRecords = sortedRecords.slice(0, 7);

    const ledgerData = limitedRecords.map((record) => {
        const dateObj = new Date(record.date);
        const month = dateObj.getMonth() + 1;
        const day = dateObj.getDate();

        return {
            id: record.id || record.date,
            date: day,
            month: getMonthName(month, 'short'),
            day: getDayName(dateObj.getDay()),
            status: record.status,
        };
    });

    return (
        <div className="rounded-[var(--radius-xl)] border border-border bg-surface-elevated/80 p-5 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)] flex flex-col h-full justify-between animate-scale-in delay-200">
            <div className="flex items-center justify-between">
                <div className="flex-1">
                    <span className="mb-1 block text-[10px] font-bold uppercase leading-none text-text-secondary tracking-wider">
                        Recent Logs
                    </span>
                    <h3 className="text-lg font-bold leading-tight text-text-primary tracking-tight">
                        Attendance History
                    </h3>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--color-accent-800)] bg-[var(--color-accent-900)] shadow-[var(--shadow-soft)]">
                    <List size={20} className="text-[var(--color-light-sea-green)]" />
                </div>
            </div>

            <div className="my-4 h-px w-full bg-border-light" />

            <div className="flex-1">
                {ledgerData.map((item, index) => (
                    <LedgerRow
                        key={item.id}
                        item={item}
                        isLast={index === ledgerData.length - 1}
                    />
                ))}
            </div>

            <div className="mt-4 pt-2">
                <button
                    onClick={() => navigate('/dashboard/attendance')}
                    className="flex w-full items-center justify-center rounded-2xl border border-border-light bg-surface-secondary py-3 hover:bg-surface-hover transition-colors shadow-inner"
                >
                    <span className="mr-2 text-xs font-bold text-[var(--color-light-sea-green)] tracking-wide">
                        View Full History
                    </span>
                    <ArrowRight size={14} className="text-[var(--color-light-sea-green)]" />
                </button>
            </div>
        </div>
    );
}
