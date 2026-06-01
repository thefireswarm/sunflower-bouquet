import { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { selectMessages } from '../store/classroomSlice';
import { selectUser } from '../store/userSlice';
import { getSocket } from '../socket';
import { Send } from 'lucide-react';

export default function ChatBox({ classId }) {
    const messages = useSelector(selectMessages);
    const user = useSelector(selectUser);
    const [text, setText] = useState('');
    const bottomRef = useRef(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const send = (e) => {
        e.preventDefault();
        if (!text.trim()) return;
        getSocket()?.emit('chat:message', { classId, message: text.trim(), userName: user.name });
        setText('');
    };

    return (
        <div className="flex flex-col h-full">
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.length === 0 && (
                    <p className="text-center text-white/20 text-sm mt-8">No messages yet. Say hi! 👋</p>
                )}
                {messages.map((m, i) => {
                    const isMe = m.userId === user?.id;
                    return (
                        <div key={i} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                            {!isMe && <span className="text-xs text-white/40 mb-1 ml-1">{m.userName}</span>}
                            <div className={`max-w-[80%] px-3.5 py-2 rounded-2xl text-sm
                ${isMe
                                    ? 'bg-brand-600 text-white rounded-br-sm'
                                    : 'bg-white/8 text-white/90 rounded-bl-sm'}`}>
                                {m.message}
                            </div>
                            <span className="text-[10px] text-white/20 mt-1 mx-1">
                                {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                        </div>
                    );
                })}
                <div ref={bottomRef} />
            </div>

            {/* Input */}
            <form onSubmit={send} className="p-3 border-t border-white/10 flex gap-2">
                <input value={text} onChange={(e) => setText(e.target.value)}
                    placeholder="Type a message…" className="input flex-1" />
                <button type="submit" disabled={!text.trim()} className="btn-primary px-3">
                    <Send className="w-4 h-4" />
                </button>
            </form>
        </div>
    );
}
