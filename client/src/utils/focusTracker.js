import { useEffect, useRef } from 'react';
import { getSocket } from '../socket';

/**
 * Custom hook that tracks page visibility and window focus,
 * emitting focus:update events to the server every 5 seconds.
 */
export function useFocusTracker(classId) {
    const isFocusedRef = useRef(!document.hidden);

    useEffect(() => {
        if (!classId) return;

        const update = (focused) => {
            isFocusedRef.current = focused;
            getSocket()?.emit('focus:update', { classId, isFocused: focused });
        };

        const onVisibilityChange = () => update(!document.hidden);
        const onBlur = () => update(false);
        const onFocus = () => update(true);

        document.addEventListener('visibilitychange', onVisibilityChange);
        window.addEventListener('blur', onBlur);
        window.addEventListener('focus', onFocus);

        // Periodic heartbeat every 5s
        const heartbeat = setInterval(() => {
            getSocket()?.emit('focus:update', { classId, isFocused: isFocusedRef.current });
        }, 5000);

        return () => {
            document.removeEventListener('visibilitychange', onVisibilityChange);
            window.removeEventListener('blur', onBlur);
            window.removeEventListener('focus', onFocus);
            clearInterval(heartbeat);
        };
    }, [classId]);
}
