import { Trophy } from 'lucide-react';

const getRankTheme = (rank) => {
    switch (rank) {
        case 1: 
            return { 
                color: "text-accent-400", 
                bg: "bg-accent-400/10 border-accent-400/20", 
                border: "border-accent-400/20", 
                icon: Trophy 
            };
        case 2:
            return {
                color: "text-white/80",
                bg: "bg-white/[0.04] border-white/10",
                border: "border-white/10",
                icon: null
            };
        case 3:
            return {
                color: "text-white/70",
                bg: "bg-white/[0.02] border-white/5",
                border: "border-white/5",
                icon: null
            };
        default: 
            return { 
                color: "text-white/35", 
                bg: "bg-white/[0.005] border-white/5", 
                border: "border-white/5", 
                icon: null 
            };
    }
}

function LeaderboardRow({ student }) {
    const theme = getRankTheme(student.rank);
    const isRank1 = student.rank === 1;
    const RankIcon = theme.icon;

    const percentage = Number(student.percentage);
    const isGood = percentage >= 80;
    const isWarning = percentage >= 50 && percentage < 80;
    const scoreColor = isGood ? 'text-accent-400' : isWarning ? 'text-amber-400' : 'text-rose-400';

    return (
        <div className={`flex items-center justify-between p-2.5 rounded-xl border ${theme.border} ${theme.bg} ${isRank1 ? 'mb-2.5 shadow-[0_0_12px_rgba(62,207,142,0.05)]' : 'mb-2'} hover:bg-white/[0.04] transition-all`}>
            <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-7 h-7 rounded-full bg-white/5 border border-white/8">
                    {isRank1 && RankIcon ? (
                        <RankIcon size={14} className={theme.color} />
                    ) : (
                        <span className={`text-xs font-semibold ${theme.color}`}>{student.rank}</span>
                    )}
                </div>
                <div>
                    <p className={`font-semibold text-sm ${isRank1 ? 'text-white font-bold' : 'text-white/80'}`}>
                        {student.name} {student.isCurrentUser && <span className="text-[9px] font-semibold text-white/90 bg-white/15 px-1.5 py-0.5 rounded ml-1.5 border border-white/10">(You)</span>}
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-3">
                <div className="flex flex-col items-end">
                    <span className={`font-semibold text-sm tabular-nums leading-none ${scoreColor}`}>
                        {percentage.toFixed(2)}%
                    </span>
                    <span className="text-[9px] font-medium text-white/35 uppercase tracking-wider mt-0.5">Score</span>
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
        <div className="rounded-xl border border-white/5 bg-black-2 p-5 hover:border-white/10 hover:shadow-card-hover transition-all duration-300 flex flex-col h-full animate-scale-in">
            <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 border border-white/5">
                        <Trophy className="h-4 w-4 text-white/50" />
                    </div>
                    <div>
                        <h3 className="text-base font-semibold text-white tracking-tight">Leaderboard</h3>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-white/35 mt-0.5">Top 5 Composite Rank</p>
                    </div>
                </div>
            </div>

            <div className="flex-1 flex flex-col overflow-hidden">
                {students.length === 0 && (
                    <div className="flex items-center justify-center py-8">
                        <p className="text-white/35 text-sm">No leaderboard data yet</p>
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
                        {rest.map(student => (
                            <LeaderboardRow key={student.studentId} student={student} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
