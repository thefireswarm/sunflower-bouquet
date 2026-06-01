import { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { clearQuestion } from '../store/classroomSlice';
import { questionAPI } from '../api';
import { Timer, CheckCircle, XCircle } from 'lucide-react';
import clsx from 'clsx';

export default function QuestionModal({ question }) {
    const dispatch = useDispatch();
    const [selected, setSelected] = useState(null);
    const [submitted, setSubmitted] = useState(false);
    const [result, setResult] = useState(null);   // true | false | null
    const [timeLeft, setTimeLeft] = useState(question.timeLimit);

    useEffect(() => {
        const interval = setInterval(() => {
            setTimeLeft((t) => {
                if (t <= 1) { clearInterval(interval); dispatch(clearQuestion()); return 0; }
                return t - 1;
            });
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    const submit = async () => {
        if (!selected || submitted) return;
        setSubmitted(true);
        try {
            const { data } = await questionAPI.respond(question.questionId, { optionId: selected });
            setResult(data.isCorrect);
        } catch { setResult(null); }
    };

    const pct = (timeLeft / question.timeLimit) * 100;
    const timerColor = pct > 50 ? '#10b981' : pct > 25 ? '#f59e0b' : '#ef4444';

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="glass p-6 max-w-lg w-full animate-slide-up">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                    <span className="badge-blue">Question</span>
                    <div className="flex items-center gap-2 text-sm font-mono">
                        <Timer className="w-4 h-4 text-white/40" />
                        <span style={{ color: timerColor }}>{timeLeft}s</span>
                    </div>
                </div>

                {/* Timer bar */}
                <div className="h-1 bg-white/10 rounded-full mb-5 overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-1000"
                        style={{ width: `${pct}%`, backgroundColor: timerColor }} />
                </div>

                <p className="text-white font-medium mb-5 text-base leading-relaxed">{question.text}</p>

                {/* Options */}
                <div className="space-y-2 mb-5">
                    {question.options?.map((opt) => (
                        <button key={opt.id} onClick={() => !submitted && setSelected(opt.id)}
                            disabled={submitted}
                            className={clsx(
                                'w-full text-left px-4 py-3 rounded-xl border text-sm transition-all',
                                submitted
                                    ? 'cursor-default opacity-70'
                                    : selected === opt.id
                                        ? 'bg-brand-600/30 border-brand-500 text-white'
                                        : 'bg-white/5 border-white/10 text-white/80 hover:bg-white/10 hover:text-white',
                            )}>
                            {opt.text}
                        </button>
                    ))}
                </div>

                {/* Result */}
                {submitted && result !== null && (
                    <div className={clsx('flex items-center gap-2 text-sm font-medium mb-4 px-4 py-2.5 rounded-xl',
                        result ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400')}>
                        {result ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                        {result ? 'Correct! Well done.' : 'Incorrect. Better luck next time!'}
                    </div>
                )}

                {!submitted ? (
                    <button onClick={submit} disabled={!selected} className="btn-primary w-full">
                        Submit Answer
                    </button>
                ) : (
                    <button onClick={() => dispatch(clearQuestion())} className="btn-ghost w-full">
                        Close
                    </button>
                )}
            </div>
        </div>
    );
}
