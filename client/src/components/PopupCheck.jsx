import { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { hidePopup } from '../store/classroomSlice';
import { getSocket } from '../socket';
import { Bell } from 'lucide-react';

const TIMEOUT = 15; // seconds

export default function PopupCheck({ classId, popupId }) {
    const dispatch = useDispatch();
    const [timeLeft, setTimeLeft] = useState(TIMEOUT);

    useEffect(() => {
        const interval = setInterval(() => {
            setTimeLeft((t) => {
                if (t <= 1) {
                    clearInterval(interval);
                    dispatch(hidePopup());
                    return 0;
                }
                return t - 1;
            });
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    const respond = () => {
        getSocket()?.emit('popup:respond', { classId, popupId });
        dispatch(hidePopup());
    };

    const pct = (timeLeft / TIMEOUT) * 100;

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="glass p-8 max-w-sm w-full text-center animate-slide-up">
                <div className="w-16 h-16 rounded-full bg-brand-600/20 border-2 border-brand-500 flex items-center justify-center mx-auto mb-4">
                    <Bell className="w-7 h-7 text-brand-400 animate-pulse-slow" />
                </div>
                <h2 className="text-lg font-bold mb-2">Are you still there?</h2>
                <p className="text-white/50 text-sm mb-6">Click below to confirm you're paying attention.</p>

                {/* Countdown ring */}
                <div className="relative w-16 h-16 mx-auto mb-6">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                        <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="2" />
                        <circle cx="18" cy="18" r="15.9" fill="none" stroke="#6366f1" strokeWidth="2"
                            strokeDasharray={`${pct} 100`} strokeLinecap="round" />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-sm font-bold">{timeLeft}s</span>
                </div>

                <button onClick={respond} className="btn-primary w-full">
                    ✓ I'm here!
                </button>
            </div>
        </div>
    );
}
