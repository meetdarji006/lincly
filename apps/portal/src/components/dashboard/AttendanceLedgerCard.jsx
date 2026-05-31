import { CheckCircle, XCircle, Clock, Calendar, Circle, List, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const getStatusTheme = (status) => {
    status = status.toUpperCase();
    switch (status) {
        case 'PRESENT': return { color: 'text-emerald-400', border: 'border-emerald-500/20 bg-emerald-500/10', icon: CheckCircle };
        case 'ABSENT': return { color: 'text-rose-400', border: 'border-rose-500/20 bg-rose-500/10', icon: XCircle };
        case 'LATE':
        case 'HALF_DAY': return { color: 'text-amber-400', border: 'border-amber-500/20 bg-amber-500/10', icon: Clock };
        case 'HOLIDAY': return { color: 'text-sky-400', border: 'border-sky-500/20 bg-sky-500/10', icon: Calendar };
        default: return { color: 'text-white/35', border: 'border-white/5 bg-white/5', icon: Circle };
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
        <div className={`flex items-center py-3.5 ${!isLast ? 'border-b border-white/5' : ''}`}>
            {/* Date Box */}
            <div className="mr-4 flex h-10 w-10 flex-col items-center justify-center rounded-lg border border-white/8 bg-white/5">
                <span className="text-sm font-semibold leading-none text-white tabular-nums">
                    {item.date}
                </span>
                <span className="text-[9px] font-semibold uppercase tracking-wider text-white/35 mt-1">
                    {item.month}
                </span>
            </div>

            {/* Context */}
            <div className="mr-2 flex-1">
                <p className="mb-0.5 text-sm font-semibold text-white">
                    {item.day}
                </p>
                <p className="text-[10px] text-white/35">
                    09:00 AM - 05:00 PM
                </p>
            </div>

            {/* Status Chip */}
            <div className={`flex items-center rounded-md border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${theme.border} ${theme.color}`}>
                <Icon size={12} className="mr-1.5" />
                <span>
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
            <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-5 hover:bg-white/[0.035] hover:border-white/12 transition-all duration-200 animate-scale-in">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex-1">
                        <span className="mb-1 block text-[10px] font-semibold uppercase leading-none text-white/35 tracking-wider">
                            Recent Logs
                        </span>
                        <h3 className="text-base font-semibold leading-tight text-white tracking-tight">
                            Attendance History
                        </h3>
                    </div>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 border border-white/8">
                        <List size={16} className="text-white/50" />
                    </div>
                </div>
                <div className="flex items-center justify-center py-8">
                    <p className="text-white/35 text-sm">No attendance records found</p>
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
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-5 hover:bg-white/[0.035] hover:border-white/12 transition-all duration-200 flex flex-col h-full justify-between animate-scale-in">
            <div>
                <div className="flex items-center justify-between">
                    <div className="flex-1">
                        <span className="mb-1 block text-[10px] font-semibold uppercase leading-none text-white/35 tracking-wider">
                            Recent Logs
                        </span>
                        <h3 className="text-base font-semibold leading-tight text-white tracking-tight">
                            Attendance History
                        </h3>
                    </div>

                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 border border-white/8">
                        <List size={16} className="text-white/50" />
                    </div>
                </div>

                <div className="my-4 h-px w-full bg-white/5" />

                <div className="space-y-0">
                    {ledgerData.map((item, index) => (
                        <LedgerRow
                            key={item.id}
                            item={item}
                            isLast={index === ledgerData.length - 1}
                        />
                    ))}
                </div>
            </div>

            <div className="mt-4">
                <button
                    onClick={() => navigate('/dashboard/attendance')}
                    className="flex w-full items-center justify-center rounded-lg border border-white/8 py-2 text-xs font-semibold text-white/50 hover:text-white hover:bg-white/5 hover:border-white/12 transition-all"
                >
                    View Full History <ArrowRight size={13} className="ml-1" />
                </button>
            </div>
        </div>
    );
}
