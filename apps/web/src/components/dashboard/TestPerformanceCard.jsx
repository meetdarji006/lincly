import { Award, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function TestPerformanceCard({ data }) {
    const navigate = useNavigate();
    
    const tests = data || [];

    return (
        <div className="rounded-[var(--radius-xl)] border border-border bg-surface-elevated/80 p-5 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)] flex-1 flex flex-col h-full justify-between animate-scale-in delay-200">
            <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-accent-900)] border border-[var(--color-accent-800)] shadow-[var(--shadow-soft)]">
                        <Award className="h-5 w-5 text-[var(--color-light-sea-green)]" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-text-primary tracking-tight">Performance</h3>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Top Marks</p>
                    </div>
                </div>
            </div>

            <div className="flex-1 space-y-5">
                {tests.length === 0 && (
                    <div className="flex items-center justify-center py-6">
                        <p className="text-text-muted text-sm font-medium">No test scores yet</p>
                    </div>
                )}
                {tests.slice(0, 3).map((test) => {
                    const percentage = test.total > 0 ? (test.score / test.total) * 100 : 0;
                    return (
                        <div key={test.id} className="group cursor-default">
                            <div className="mb-2 flex items-end justify-between">
                                <div className="flex flex-col">
                                    <span className="text-sm font-bold text-text-primary transition-colors group-hover:text-[var(--color-light-sea-green)]">
                                        {test.subject}
                                    </span>
                                    <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider mt-0.5">
                                        {test.date}
                                    </span>
                                </div>
                                <div className="flex flex-col items-end">
                                    <span className="text-sm font-bold tabular-nums text-text-primary">
                                        {test.score}<span className="text-xs text-text-muted">/{test.total}</span>
                                    </span>
                                    <span className="text-[10px] font-bold text-text-muted mt-0.5">{percentage.toFixed(0)}%</span>
                                </div>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-secondary shadow-inner">
                                <div
                                    className="h-full rounded-full transition-all duration-1000 ease-out"
                                    style={{
                                        width: `${percentage}%`,
                                        backgroundColor: percentage >= 90 ? 'var(--color-success)' : percentage >= 75 ? 'var(--color-light-sea-green)' : 'var(--color-warning)'
                                    }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="mt-4 pt-2">
                <button
                    onClick={() => navigate('/dashboard/tests')}
                    className="flex w-full items-center justify-center rounded-xl py-2 text-xs font-bold text-text-secondary hover:text-[var(--color-light-sea-green)] transition-colors hover:bg-surface-hover/50"
                >
                    View All Scores <ChevronRight size={14} className="ml-1" />
                </button>
            </div>
        </div>
    );
}
