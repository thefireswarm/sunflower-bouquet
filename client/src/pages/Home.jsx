import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { logout, selectUser, selectUserRole } from '../store/userSlice';
import { classroomAPI } from '../api';
import { connectSocket, disconnectSocket } from '../socket';
import { BookOpen, Plus, LogIn, LogOut, BarChart2, Users, Loader2, RefreshCw } from 'lucide-react';
import clsx from 'clsx';

export default function Home() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const user = useSelector(selectUser);
    const role = useSelector(selectUserRole);
    const token = useSelector((s) => s.user.token);

    const [classes, setClasses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const [joining, setJoining] = useState(false);
    const [showCreate, setShowCreate] = useState(false);
    const [showJoin, setShowJoin] = useState(false);
    const [createForm, setCreateForm] = useState({ title: '', description: '' });
    const [joinCode, setJoinCode] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        connectSocket(token);
        fetchClasses();
        return () => disconnectSocket();
    }, []);

    const fetchClasses = async () => {
        setLoading(true);
        try {
            const { data } = await classroomAPI.list();
            setClasses(data.classrooms);
        } catch { /* handled globally */ }
        finally { setLoading(false); }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        setCreating(true); setError('');
        try {
            await classroomAPI.create(createForm);
            setShowCreate(false);
            setCreateForm({ title: '', description: '' });
            fetchClasses();
        } catch (err) { setError(err.response?.data?.message || 'Failed to create class'); }
        finally { setCreating(false); }
    };

    const handleJoin = async (e) => {
        e.preventDefault();
        setJoining(true); setError('');
        try {
            const { data } = await classroomAPI.join(joinCode.trim().toUpperCase());
            navigate(`/classroom/${data.classroom.id}`);
        } catch (err) { setError(err.response?.data?.message || 'Invalid class code'); }
        finally { setJoining(false); }
    };

    const statusBadge = (status) => ({
        LIVE: <span className="badge-green">● Live</span>,
        SCHEDULED: <span className="badge-yellow">Scheduled</span>,
        ENDED: <span className="badge-red">Ended</span>,
    }[status]);

    const getClassItem = (item) => role === 'TEACHER' ? item : item.class;

    return (
        <div className="min-h-screen p-6 max-w-5xl mx-auto">
            {/* Header */}
            <header className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center">
                        <BookOpen className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-lg font-bold text-white">Remote Classroom</h1>
                        <p className="text-xs text-white/40">{user?.name} · {role}</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={fetchClasses} className="btn-ghost p-2.5">
                        <RefreshCw className="w-4 h-4" />
                    </button>
                    <button onClick={() => dispatch(logout())} className="btn-ghost">
                        <LogOut className="w-4 h-4" /> Sign out
                    </button>
                </div>
            </header>

            {/* Action buttons */}
            <div className="flex gap-3 mb-8">
                {role === 'TEACHER' && (
                    <button onClick={() => { setShowCreate(true); setShowJoin(false); setError(''); }} className="btn-primary">
                        <Plus className="w-4 h-4" /> Create Class
                    </button>
                )}
                <button onClick={() => { setShowJoin(true); setShowCreate(false); setError(''); }} className="btn-ghost">
                    <LogIn className="w-4 h-4" /> Join with Code
                </button>
            </div>

            {/* Create form */}
            {showCreate && (
                <div className="glass p-6 mb-6 animate-fade-in">
                    <h2 className="text-base font-semibold mb-4">New Classroom</h2>
                    <form onSubmit={handleCreate} className="space-y-3">
                        <input placeholder="Class title" value={createForm.title} required
                            onChange={(e) => setCreateForm((f) => ({ ...f, title: e.target.value }))} className="input" />
                        <input placeholder="Description (optional)" value={createForm.description}
                            onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))} className="input" />
                        {error && <p className="text-red-400 text-sm">{error}</p>}
                        <div className="flex gap-2">
                            <button type="submit" disabled={creating} className="btn-primary">
                                {creating && <Loader2 className="w-4 h-4 animate-spin" />} Create
                            </button>
                            <button type="button" onClick={() => setShowCreate(false)} className="btn-ghost">Cancel</button>
                        </div>
                    </form>
                </div>
            )}

            {/* Join form */}
            {showJoin && (
                <div className="glass p-6 mb-6 animate-fade-in">
                    <h2 className="text-base font-semibold mb-4">Join a Class</h2>
                    <form onSubmit={handleJoin} className="space-y-3">
                        <input placeholder="Enter 6-character code" value={joinCode} maxLength={6}
                            onChange={(e) => setJoinCode(e.target.value.toUpperCase())} required
                            className="input uppercase tracking-widest text-center text-lg font-bold" />
                        {error && <p className="text-red-400 text-sm">{error}</p>}
                        <div className="flex gap-2">
                            <button type="submit" disabled={joining} className="btn-primary">
                                {joining && <Loader2 className="w-4 h-4 animate-spin" />} Join
                            </button>
                            <button type="button" onClick={() => setShowJoin(false)} className="btn-ghost">Cancel</button>
                        </div>
                    </form>
                </div>
            )}

            {/* Class list */}
            <section>
                <h2 className="text-sm font-semibold text-white/50 uppercase tracking-wider mb-4">
                    {role === 'TEACHER' ? 'My Classes' : 'Enrolled Classes'}
                </h2>

                {loading ? (
                    <div className="flex justify-center py-16">
                        <Loader2 className="w-8 h-8 animate-spin text-brand-400" />
                    </div>
                ) : classes.length === 0 ? (
                    <div className="glass p-12 text-center text-white/30">
                        <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-30" />
                        <p>No classes yet. {role === 'TEACHER' ? 'Create one to get started.' : 'Join one with a code.'}</p>
                    </div>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {classes.map((item) => {
                            const cls = getClassItem(item);
                            return (
                                <div key={cls.id} className="glass p-5 flex flex-col gap-3 hover:bg-white/8 transition-colors">
                                    <div className="flex items-start justify-between">
                                        <h3 className="font-semibold text-white truncate">{cls.title}</h3>
                                        {statusBadge(cls.status)}
                                    </div>
                                    {cls.description && <p className="text-sm text-white/40 line-clamp-2">{cls.description}</p>}
                                    <div className="flex items-center gap-2 text-xs text-white/30">
                                        <Users className="w-3.5 h-3.5" />
                                        {cls._count?.enrollments ?? 0} students
                                        {role === 'TEACHER' && (
                                            <span className="ml-auto font-mono bg-white/5 px-2 py-0.5 rounded">{cls.code}</span>
                                        )}
                                    </div>
                                    <div className="flex gap-2 mt-auto">
                                        <button onClick={() => navigate(`/classroom/${cls.id}`)}
                                            className={clsx('btn-primary flex-1 text-xs py-2',
                                                cls.status === 'ENDED' && 'opacity-50 cursor-not-allowed')}
                                            disabled={cls.status === 'ENDED'}>
                                            {cls.status === 'LIVE' ? '● Enter' : 'Open'}
                                        </button>
                                        {role === 'TEACHER' && (
                                            <button onClick={() => navigate(`/dashboard/${cls.id}`)} className="btn-ghost text-xs py-2 px-3">
                                                <BarChart2 className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}
