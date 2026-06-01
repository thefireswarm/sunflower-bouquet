import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { selectParticipants } from '../store/classroomSlice';
import { selectUser } from '../store/userSlice';
import { getSocket } from '../socket';
import SimplePeer from 'simple-peer';
import { MicOff, VideoOff } from 'lucide-react';

export default function VideoGrid({ classId, localStreamRef }) {
    const participants = useSelector(selectParticipants);
    const user = useSelector(selectUser);
    const localVideoRef = useRef(null);
    const peersRef = useRef({});   // socketId → SimplePeer instance
    const [remoteStreams, setRemoteStreams] = useState({}); // socketId → stream
    const [camOn, setCamOn] = useState(true);
    const [micOn, setMicOn] = useState(true);

    useEffect(() => {
        startLocalStream();
        const socket = getSocket();
        if (!socket) return;

        socket.on('room:user-joined', ({ socketId }) => {
            if (socketId === socket.id) return;
            createPeer(socketId, true);
        });

        socket.on('webrtc:offer', ({ fromSocketId, offer }) => handleOffer(fromSocketId, offer));
        socket.on('webrtc:answer', ({ fromSocketId, answer }) => peersRef.current[fromSocketId]?.signal(answer));
        socket.on('webrtc:ice', ({ fromSocketId, candidate }) => peersRef.current[fromSocketId]?.signal(candidate));
        socket.on('room:user-left', ({ socketId }) => {
            peersRef.current[socketId]?.destroy();
            delete peersRef.current[socketId];
            setRemoteStreams((s) => { const n = { ...s }; delete n[socketId]; return n; });
        });

        return () => {
            localStreamRef.current?.getTracks().forEach((t) => t.stop());
            Object.values(peersRef.current).forEach((p) => p.destroy());
        };
    }, []);

    const startLocalStream = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            localStreamRef.current = stream;
            if (localVideoRef.current) localVideoRef.current.srcObject = stream;
        } catch (e) {
            console.warn('Camera/mic not available:', e.message);
        }
    };

    const createPeer = (targetSocketId, initiator) => {
        const socket = getSocket();
        const peer = new SimplePeer({
            initiator,
            stream: localStreamRef.current || undefined,
            trickle: true,
        });

        peer.on('signal', (data) => {
            const event = data.type === 'offer' ? 'webrtc:offer'
                : data.type === 'answer' ? 'webrtc:answer'
                    : 'webrtc:ice';
            socket.emit(event, { targetSocketId, [data.type === 'offer' ? 'offer' : data.type === 'answer' ? 'answer' : 'candidate']: data });
        });

        peer.on('stream', (stream) => {
            setRemoteStreams((s) => ({ ...s, [targetSocketId]: stream }));
        });

        peer.on('error', (e) => console.warn('Peer error:', e.message));
        peersRef.current[targetSocketId] = peer;
        return peer;
    };

    const handleOffer = (fromSocketId, offer) => {
        const peer = createPeer(fromSocketId, false);
        peer.signal(offer);
    };

    const toggleCam = () => {
        localStreamRef.current?.getVideoTracks().forEach((t) => { t.enabled = !camOn; });
        setCamOn((v) => !v);
    };

    const toggleMic = () => {
        localStreamRef.current?.getAudioTracks().forEach((t) => { t.enabled = !micOn; });
        setMicOn((v) => !v);
    };

    const allVideos = [
        { id: 'local', label: `${user?.name} (You)`, ref: localVideoRef, stream: null },
        ...Object.entries(remoteStreams).map(([sid, stream]) => ({
            id: sid,
            label: participants.find((p) => p.socketId === sid)?.userName || 'Participant',
            ref: null,
            stream,
        })),
    ];

    return (
        <div className="h-full flex flex-col">
            <div className="flex-1 grid gap-2 p-3 auto-rows-fr"
                style={{ gridTemplateColumns: `repeat(${Math.min(allVideos.length, 3)}, 1fr)` }}>
                {allVideos.map(({ id, label, ref, stream }) => (
                    <VideoTile key={id} label={label} videoRef={ref} stream={stream} />
                ))}
            </div>

            {/* Controls */}
            <div className="flex justify-center gap-3 p-3 border-t border-white/10">
                <button onClick={toggleMic}
                    className={micOn ? 'btn-ghost p-3' : 'btn-danger p-3'}>
                    <MicOff className="w-4 h-4" />
                </button>
                <button onClick={toggleCam}
                    className={camOn ? 'btn-ghost p-3' : 'btn-danger p-3'}>
                    <VideoOff className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
}

function VideoTile({ label, videoRef, stream }) {
    const tileRef = useRef(null);

    useEffect(() => {
        if (stream && tileRef.current) tileRef.current.srcObject = stream;
    }, [stream]);

    return (
        <div className="relative bg-surface-700 rounded-xl overflow-hidden aspect-video flex items-center justify-center">
            <video ref={videoRef || tileRef} autoPlay playsInline muted={!stream}
                className="w-full h-full object-cover" />
            <span className="absolute bottom-2 left-2 text-xs bg-black/50 px-2 py-0.5 rounded-full text-white/80">
                {label}
            </span>
        </div>
    );
}
