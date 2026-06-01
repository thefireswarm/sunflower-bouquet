import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setCredentials } from '../store/userSlice';
import { authAPI } from '../api';
import { BookOpen, Mail, Lock, User, Loader2 } from 'lucide-react';

export default function Login() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [mode, setMode] = useState('login');   // 'login' | 'register'
    const [role, setRole] = useState('STUDENT');
    const [form, setForm] = useState({ name: '', email: '', password: '' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const fn = mode === 'login' ? authAPI.login : authAPI.register;
            const body = mode === 'login' ? { email: form.email, password: form.password }
                : { name: form.name, email: form.email, password: form.password, role };
            const { data } = await fn(body);
            dispatch(setCredentials({ user: data.user, token: data.token }));
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.message || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <div className="w-full max-w-md animate-slide-up">
                {/* Logo */}
                <div className="flex flex-col items-center mb-8">
                    <div className="w-14 h-14 rounded-2xl bg-brand-600 flex items-center justify-center mb-4 shadow-lg shadow-brand-900/50">
                        <BookOpen className="w-7 h-7 text-white" />
                    </div>
                    <h1 className="text-2xl font-bold text-white">Remote Classroom</h1>
                    <p className="text-white/50 text-sm mt-1">Learn together, anywhere</p>
                </div>

                {/* Card */}
                <div className="glass p-8">
                    {/* Tabs */}
                    <div className="flex rounded-xl bg-white/5 p-1 mb-6">
                        {['login', 'register'].map((m) => (
                            <button key={m} onClick={() => { setMode(m); setError(''); }}
                                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all capitalize
                  ${mode === m ? 'bg-brand-600 text-white shadow' : 'text-white/50 hover:text-white'}`}>
                                {m}
                            </button>
                        ))}
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {mode === 'register' && (
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                                <input name="name" placeholder="Full name" value={form.name}
                                    onChange={handleChange} required className="input pl-10" />
                            </div>
                        )}

                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                            <input name="email" type="email" placeholder="Email address" value={form.email}
                                onChange={handleChange} required className="input pl-10" />
                        </div>

                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                            <input name="password" type="password" placeholder="Password" value={form.password}
                                onChange={handleChange} required className="input pl-10" />
                        </div>

                        {mode === 'register' && (
                            <div className="flex gap-3">
                                {['STUDENT', 'TEACHER'].map((r) => (
                                    <button key={r} type="button" onClick={() => setRole(r)}
                                        className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all
                      ${role === r
                                                ? 'bg-brand-600 border-brand-500 text-white'
                                                : 'bg-white/5 border-white/10 text-white/60 hover:text-white'}`}>
                                        {r === 'STUDENT' ? '🎓 Student' : '👨‍🏫 Teacher'}
                                    </button>
                                ))}
                            </div>
                        )}

                        {error && (
                            <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-2">
                                {error}
                            </p>
                        )}

                        <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
                            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                            {mode === 'login' ? 'Sign In' : 'Create Account'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
