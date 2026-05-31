import { Trophy, Medal } from 'lucide-react';

const getRankTheme = (rank) => {
    switch (rank) {
        case 1: return { color: "text-amber-400", bg: "bg-amber-400/10", border: "border-amber-400/20", icon: Trophy };
        case 2: return { color: "text-slate-300", bg: "bg-slate-300/10", border: "border-slate-300/20", icon: Medal };
        case 3: return { color: "text-orange-400", bg: "bg-orange-400/10", border: "border-orange-400/20", icon: Medal };
        default: return { color: "text-text-muted", bg: "bg-surface-secondary", border: "border-border-light", icon: null };
    }
}

function LeaderboardRow({ student }) {
    const theme = getRankTheme(student.rank);
    const isTop3 = student.rank <= 3;
    const RankIcon = theme.icon;

    return (
        <div className={`flex items-center justify-between p-3 rounded-2xl border ${theme.border} ${theme.bg} ${isTop3 ? 'mb-3 shadow-inner' : 'mb-2'}`}>
            <div className="flex items-center gap-3">
                <div className={`flex items-center justify-center w-8 h-8 rounded-full ${isTop3 ? 'bg-black/20' : 'bg-surface-elevated border border-border'}`}>
                    {isTop3 ? <RankIcon size={16} className={theme.color} /> : <span className="text-xs font-bold text-text-secondary">{student.rank}</span>}
                </div>
                <div>
                    <p className={`font-bold text-sm ${isTop3 ? 'text-text-primary' : 'text-text-secondary'}`}>
                        {student.name} {student.isCurrentUser && <span className="text-[10px] text-[var(--color-light-sea-green)] font-bold ml-1">(You)</span>}
                    </p>
                </div>
            </div>
            
            <div className="flex items-center gap-3">
                <div className="flex flex-col items-end">
                    <span className={`font-bold text-sm tabular-nums leading-none ${isTop3 ? theme.color : 'text-text-primary'}`}>
                        {student.percentage}%
                    </span>
                    <span className="text-[9px] font-bold text-text-muted uppercase tracking-wider mt-1">Score</span>
                </div>
            </div>
        </div>
    );
}

export default function BatchLeaderboardCard({ data }) {
    const students = data || [];
    const top3 = students.slice(0, 3);
    const rest = students.slice(3, 10);

    return (
        <div className="rounded-[var(--radius-xl)] border border-border bg-surface-elevated/80 p-5 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)] flex flex-col h-full animate-scale-in delay-300">
            <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 border border-amber-500/20 shadow-[var(--shadow-soft)]">
                        <Trophy className="h-5 w-5 text-amber-400" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-text-primary tracking-tight">Leaderboard</h3>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Top 10 Batch Rank</p>
                    </div>
                </div>
            </div>

            <div className="flex-1 flex flex-col overflow-hidden">
                {students.length === 0 && (
                    <div className="flex items-center justify-center py-8">
                        <p className="text-text-muted text-sm font-medium">No leaderboard data yet</p>
                    </div>
                )}
                <div className="mb-2">
                    {top3.map(student => (
                        <LeaderboardRow key={student.studentId} student={student} />
                    ))}
                </div>
                
                {/* Scrollable list for ranks 4-10 */}
                {rest.length > 0 && (
                    <div className="flex-1 overflow-y-auto pr-1 space-y-2 relative" style={{ maxHeight: '200px' }}>
                        <div className="absolute inset-x-0 top-0 h-4 bg-gradient-to-b from-surface-elevated to-transparent z-10 pointer-events-none" />
                        {rest.map(student => (
                            <LeaderboardRow key={student.studentId} student={student} />
                        ))}
                        <div className="absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-surface-elevated to-transparent z-10 pointer-events-none" />
                    </div>
                )}
            </div>
        </div>
    );
}
