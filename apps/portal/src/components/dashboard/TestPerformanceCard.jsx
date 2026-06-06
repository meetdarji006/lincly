import { Award, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function TestPerformanceCard({ data }) {
    const navigate = useNavigate();
    
    const tests = data || [];

    return (
        <div className="rounded-xl border border-white/5 bg-black-2 p-5 hover:border-white/10 hover:shadow-card-hover transition-all duration-300 flex-1 flex flex-col h-full justify-between animate-scale-in">
            <div>
                <div className="mb-5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 border border-white/5">
                            <Award className="h-4 w-4 text-white/50" />
                        </div>
                        <div>
                            <h3 className="text-base font-semibold text-white tracking-tight">Performance</h3>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-white/35 mt-0.5">Top Marks</p>
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    {tests.length === 0 && (
                        <div className="flex items-center justify-center py-6">
                            <p className="text-white/35 text-sm">No test scores yet</p>
                        </div>
                    )}
                    {tests.slice(0, 3).map((test) => {
                        const percentage = test.total > 0 ? (test.score / test.total) * 100 : 0;
                        const isGood = percentage >= 80;
                        const isWarning = percentage >= 50 && percentage < 80;
                        const colorClass = isGood 
                            ? 'bg-accent-400' 
                            : isWarning 
                                ? 'bg-amber-500' 
                                : 'bg-red-500';
                        const textClass = isGood ? 'text-accent-400' : isWarning ? 'text-amber-400' : 'text-rose-400';
                        return (
                            <div key={test.id} className="group cursor-default">
                                <div className="mb-1.5 flex items-end justify-between">
                                    <div className="flex flex-col">
                                        <span className="text-sm font-semibold text-white/90 transition-colors">
                                            {test.subject}
                                        </span>
                                        <span className="text-[10px] text-white/35 uppercase tracking-wider mt-0.5">
                                            {test.date}
                                        </span>
                                    </div>
                                    <div className="flex flex-col items-end">
                                        <span className="text-sm font-semibold tabular-nums text-white">
                                            {test.score}<span className="text-xs text-white/30">/{test.total}</span>
                                        </span>
                                        <span className={`text-[10px] font-semibold ${textClass} mt-0.5`}>{percentage.toFixed(0)}%</span>
                                    </div>
                                </div>
                                <div className="h-2 w-full overflow-hidden rounded-full bg-white/5">
                                    <div
                                        className={`h-full rounded-full transition-all duration-1000 ease-out ${colorClass}`}
                                        style={{
                                            width: `${percentage}%`,
                                        }}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="mt-4">
                <button
                    onClick={() => navigate('/dashboard/tests')}
                    className="flex w-full items-center justify-center rounded-lg border border-white/5 py-2 text-xs font-semibold text-white/50 hover:text-white hover:bg-white/5 hover:border-white/10 transition-all cursor-pointer"
                >
                    View All Scores <ChevronRight size={13} className="ml-1" />
                </button>
            </div>
        </div>
    );
}
