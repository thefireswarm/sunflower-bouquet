import { Trophy } from 'lucide-react';

const MEDAL = ['🥇', '🥈', '🥉'];

export default function Leaderboard({ data }) {
    return (
        <div className="glass p-5">
            <div className="flex items-center gap-2 mb-4">
                <Trophy className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-white/60 uppercase tracking-wider">Leaderboard</h3>
            </div>

            {data.length === 0 ? (
                <p className="text-white/20 text-sm text-center py-6">No scores yet</p>
            ) : (
                <ol className="space-y-2">
                    {data.map((entry) => (
                        <li key={entry.userId}
                            className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/8 transition-colors">
                            <span className="text-lg w-6 text-center">
                                {MEDAL[entry.rank - 1] ?? <span className="text-white/30 text-sm font-mono">#{entry.rank}</span>}
                            </span>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-white truncate">{entry.name}</p>
                            </div>
                            <span className="text-sm font-bold text-brand-300 tabular-nums">{entry.points} pts</span>
                        </li>
                    ))}
                </ol>
            )}
        </div>
    );
}
