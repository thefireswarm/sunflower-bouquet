import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams, useNavigate } from 'react-router-dom';
import { selectUser, selectUserRole, selectToken } from '../store/userSlice';
import {
    setCurrentClass, addParticipant, removeParticipant, clearParticipants,
    addMessage, raiseHand, setActiveQuestion, clearQuestion, showPopup, resetClassroom,
    selectCurrentClass, selectPopup, selectActiveQuestion,
} from '../store/classroomSlice';
import { classroomAPI } from '../api';
import { getSocket, connectSocket, disconnectSocket } from '../socket';
import ChatBox from '../components/ChatBox';
import VideoGrid from '../components/VideoGrid';
import PopupCheck from '../components/PopupCheck';
import QuestionModal from '../components/QuestionModal';
import { Hand, MessageSquare, Video, BarChart2, LogOut, Play, Square, Loader2 } from 'lucide-react';
import { useFocusTracker } from '../utils/focusTracker';

export default function Classroom() {
    const { id } = useParams();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const user = useSelector(selectUser);
    const role = useSelector(selectUserRole);
    const token = useSelector(selectToken);
    const cls = useSelector(selectCurrentClass);
    const popup = useSelector(selectPopup);
    const question = useSelector(selectActiveQuestion);

    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState('video'); // 'video' | 'chat'
    const [handRaised, setHandRaised] = useState(false);
    const localStreamRef = useRef(null);

    useFocusTracker(id);

    useEffect(() => {
        const socket = connectSocket(token);
        loadClass(socket);
        return () => {
            socket.emit('room:leave', { classId: id });
            dispatch(resetClassroom());
        };
    }, [id]);

    const loadClass = async (socket) => {
        try {
            const { data } = await classroomAPI.get(id);
            dispatch(setCurrentClass(data.classroom));

            // Join socket room
            socket.emit('room:join', { classId: id, userName: user.name });

            // Socket listeners
            socket.on('room:user-joined', (p) => dispatch(addParticipant(p)));
            socket.on('room:user-left', (p) => dispatch(removeParticipant(p)));
            socket.on('chat:message', (m) => dispatch(addMessage(m)));
            socket.on('hand:raised', ({ userId }) => dispatch(raiseHand(userId)));
            socket.on('question:activated', (q) => dispatch(setActiveQuestion(q)));
            socket.on('engagement:popup', ({ popupId }) => dispatch(showPopup({ popupId })));
            socket.on('class:ended', () => navigate('/'));
        } catch { navigate('/'); }
        finally { setLoading(false); }
    };

    const toggleHand = () => {
        const socket = getSocket();
        if (!handRaised) socket?.emit('hand:raise', { classId: id, userName: user.name });
        setHandRaised((h) => !h);
    };

    const handleStartClass = async () => {
        await classroomAPI.start(id);
        dispatch(setCurrentClass({ ...cls, status: 'LIVE' }));
    };

    const handleEndClass = async () => {
        await classroomAPI.end(id);
        navigate('/');
    };

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-brand-400" />
        </div>
    );

    return (
        <div className="min-h-screen flex flex-col">
            {/* Top bar */}
            <header className="glass border-b border-white/10 px-6 py-3 flex items-center justify-between rounded-none">
                <div>
                    <h1 className="font-bold text-white">{cls?.title}</h1>
                    <p className="text-xs text-white/40">{cls?.status === 'LIVE' ? '● Live' : cls?.status}</p>
                </div>
                <div className="flex items-center gap-2">
                    {role === 'TEACHER' && cls?.status === 'SCHEDULED' && (
                        <button onClick={handleStartClass} className="btn-primary text-xs py-2">
                            <Play className="w-3.5 h-3.5" /> Start Class
                        </button>
                    )}
                    {role === 'TEACHER' && cls?.status === 'LIVE' && (
                        <>
                            <button onClick={() => navigate(`/dashboard/${id}`)} className="btn-ghost text-xs py-2">
                                <BarChart2 className="w-3.5 h-3.5" /> Analytics
                            </button>
                            <button onClick={handleEndClass} className="btn-danger text-xs py-2">
                                <Square className="w-3.5 h-3.5" /> End Class
                            </button>
                        </>
                    )}
                    {role === 'STUDENT' && (
                        <button onClick={toggleHand}
                            className={handRaised ? 'btn-primary text-xs py-2' : 'btn-ghost text-xs py-2'}>
                            <Hand className="w-3.5 h-3.5" /> {handRaised ? 'Lower Hand' : 'Raise Hand'}
                        </button>
                    )}
                    <button onClick={() => navigate('/')} className="btn-ghost text-xs py-2">
                        <LogOut className="w-3.5 h-3.5" /> Leave
                    </button>
                </div>
            </header>

            {/* Main area */}
            <div className="flex flex-1 overflow-hidden">
                {/* Video / Chat tabs */}
                <div className="flex-1 flex flex-col">
                    <div className="flex border-b border-white/10 px-4">
                        {[['video', <Video key="v" className="w-4 h-4" />, 'Video'],
                        ['chat', <MessageSquare key="c" className="w-4 h-4" />, 'Chat']].map(([key, icon, label]) => (
                            <button key={key} onClick={() => setTab(key)}
                                className={`flex items-center gap-1.5 px-4 py-3 text-sm font-medium border-b-2 transition-colors
                  ${tab === key ? 'border-brand-500 text-white' : 'border-transparent text-white/40 hover:text-white'}`}>
                                {icon}{label}
                            </button>
                        ))}
                    </div>

                    <div className="flex-1 overflow-hidden">
                        {tab === 'video' ? (
                            <VideoGrid classId={id} localStreamRef={localStreamRef} />
                        ) : (
                            <ChatBox classId={id} />
                        )}
                    </div>
                </div>
            </div>

            {/* Overlays */}
            {popup.visible && <PopupCheck classId={id} popupId={popup.id} />}
            {question && <QuestionModal question={question} onClose={() => dispatch(clearQuestion())} />}
        </div>
    );
}
