import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { analyticsAPI, classroomAPI, questionAPI } from '../api';
import AnalyticsCharts from '../components/AnalyticsCharts';
import Leaderboard from '../components/Leaderboard';
import { ArrowLeft, Plus, Loader2, Target, Eye, CheckCircle, Zap } from 'lucide-react';

export default function Dashboard() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [cls, setCls] = useState(null);
    const [analytics, setAnalytics] = useState(null);
    const [leaderboard, setLb] = useState([]);
    const [loading, setLoading] = useState(true);
    const [qForm, setQForm] = useState({ text: '', options: [{ text: '', isCorrect: true }, { text: '', isCorrect: false }] });
    const [showQForm, setShowQForm] = useState(false);
    const [creating, setCreating] = useState(false);

    useEffect(() => { loadData(); }, [id]);

    const loadData = async () => {
        setLoading(true);
        try {
            const [clsRes, analyticsRes, lbRes] = await Promise.all([
                classroomAPI.get(id),
                analyticsAPI.get(id),
                analyticsAPI.leaderboard(id),
            ]);
            setCls(clsRes.data.classroom);
            setAnalytics(analyticsRes.data.analytics);
            setLb(lbRes.data.leaderboard);
        } catch { /* handled */ }
        finally { setLoading(false); }
    };

    const handleCreateQuestion = async (e) => {
        e.preventDefault();
        setCreating(true);
        try {
            const { data } = await questionAPI.create({ classId: id, ...qForm });
            await questionAPI.activate(data.question.id);
            setShowQForm(false);
            setQForm({ text: '', options: [{ text: '', isCorrect: true }, { text: '', isCorrect: false }] });
        } catch { /* handled */ }
        finally { setCreating(false); }
    };

    const addOption = () => setQForm((f) => ({ ...f, options: [...f.options, { text: '', isCorrect: false }] }));
    const updateOption = (i, field, val) => setQForm((f) => {
        const opts = [...f.options];
        opts[i] = { ...opts[i], [field]: val };
        return { ...f, options: opts };
    });

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-brand-400" />
        </div>
    );

    const stats = [
        { label: 'Engagement', value: `${analytics?.engagementScore ?? 0}%`, icon: <Zap className="w-5 h-5 text-brand-400" /> },
        { label: 'Attendance', value: `${analytics?.attendanceScore ?? 0}%`, icon: <Target className="w-5 h-5 text-emerald-400" /> },
        { label: 'Focus', value: `${analytics?.focusScore ?? 0}%`, icon: <Eye className="w-5 h-5 text-amber-400" /> },
        { label: 'Quiz Score', value: `${analytics?.quizScore ?? 0}%`, icon: <CheckCircle className="w-5 h-5 text-sky-400" /> },
    ];

    return (
        <div className="min-h-screen p-6 max-w-6xl mx-auto">
            {/* Header */}
            <header className="flex items-center gap-4 mb-8">
                <button onClick={() => navigate(-1)} className="btn-ghost p-2.5">
                    <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                    <h1 className="text-xl font-bold">{cls?.title} — Analytics</h1>
                    <p className="text-sm text-white/40">{analytics?.enrollments ?? 0} enrolled students</p>
                </div>
                <button onClick={() => setShowQForm(true)} className="btn-primary ml-auto">
                    <Plus className="w-4 h-4" /> Ask Question
                </button>
            </header>

            {/* Stat cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {stats.map(({ label, value, icon }) => (
                    <div key={label} className="stat-card">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs text-white/40 uppercase tracking-wider">{label}</span>
                            {icon}
                        </div>
                        <span className="text-3xl font-bold text-white">{value}</span>
                    </div>
                ))}
            </div>

            {/* Charts + Leaderboard */}
            <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    <AnalyticsCharts analytics={analytics} />
                </div>
                <div>
                    <Leaderboard data={leaderboard} />
                </div>
            </div>

            {/* Question form modal */}
            {showQForm && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="glass p-6 w-full max-w-lg animate-slide-up">
                        <h2 className="text-base font-semibold mb-4">Create & Broadcast Question</h2>
                        <form onSubmit={handleCreateQuestion} className="space-y-4">
                            <textarea placeholder="Question text..." value={qForm.text} required rows={3}
                                onChange={(e) => setQForm((f) => ({ ...f, text: e.target.value }))}
                                className="input resize-none" />
                            <div className="space-y-2">
                                {qForm.options.map((opt, i) => (
                                    <div key={i} className="flex items-center gap-2">
                                        <input type="radio" name="correct" checked={opt.isCorrect}
                                            onChange={() => setQForm((f) => ({
                                                ...f,
                                                options: f.options.map((o, j) => ({ ...o, isCorrect: j === i })),
                                            }))}
                                            className="accent-brand-500" />
                                        <input placeholder={`Option ${i + 1}`} value={opt.text} required
                                            onChange={(e) => updateOption(i, 'text', e.target.value)} className="input" />
                                    </div>
                                ))}
                                <button type="button" onClick={addOption} className="btn-ghost text-xs py-1.5">+ Add option</button>
                            </div>
                            <div className="flex gap-2">
                                <button type="submit" disabled={creating} className="btn-primary">
                                    {creating && <Loader2 className="w-4 h-4 animate-spin" />} Broadcast
                                </button>
                                <button type="button" onClick={() => setShowQForm(false)} className="btn-ghost">Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
