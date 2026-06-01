import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    currentClass: null,
    participants: [],   // { userId, userName, socketId, isMuted, isCameraOff }
    messages: [],       // { userId, userName, message, timestamp }
    raisedHands: [],    // userIds
    activeQuestion: null,
    popupVisible: false,
    popupId: null,
    leaderboard: [],
    analytics: null,
};

const classroomSlice = createSlice({
    name: 'classroom',
    initialState,
    reducers: {
        setCurrentClass(state, { payload }) {
            state.currentClass = payload;
        },
        addParticipant(state, { payload }) {
            if (!state.participants.find((p) => p.socketId === payload.socketId)) {
                state.participants.push(payload);
            }
        },
        removeParticipant(state, { payload }) {
            state.participants = state.participants.filter((p) => p.socketId !== payload.socketId);
        },
        clearParticipants(state) {
            state.participants = [];
        },
        addMessage(state, { payload }) {
            state.messages.push(payload);
            if (state.messages.length > 200) state.messages.shift();
        },
        raiseHand(state, { payload }) {
            if (!state.raisedHands.includes(payload)) state.raisedHands.push(payload);
        },
        lowerHand(state, { payload }) {
            state.raisedHands = state.raisedHands.filter((id) => id !== payload);
        },
        setActiveQuestion(state, { payload }) {
            state.activeQuestion = payload;
        },
        clearQuestion(state) {
            state.activeQuestion = null;
        },
        showPopup(state, { payload }) {
            state.popupVisible = true;
            state.popupId = payload.popupId;
        },
        hidePopup(state) {
            state.popupVisible = false;
            state.popupId = null;
        },
        setLeaderboard(state, { payload }) {
            state.leaderboard = payload;
        },
        setAnalytics(state, { payload }) {
            state.analytics = payload;
        },
        resetClassroom() {
            return initialState;
        },
    },
});

export const {
    setCurrentClass, addParticipant, removeParticipant, clearParticipants,
    addMessage, raiseHand, lowerHand,
    setActiveQuestion, clearQuestion,
    showPopup, hidePopup,
    setLeaderboard, setAnalytics,
    resetClassroom,
} = classroomSlice.actions;

// Selectors
export const selectCurrentClass = (s) => s.classroom.currentClass;
export const selectParticipants = (s) => s.classroom.participants;
export const selectMessages = (s) => s.classroom.messages;
export const selectRaisedHands = (s) => s.classroom.raisedHands;
export const selectActiveQuestion = (s) => s.classroom.activeQuestion;
export const selectPopup = (s) => ({ visible: s.classroom.popupVisible, id: s.classroom.popupId });
export const selectLeaderboard = (s) => s.classroom.leaderboard;
export const selectAnalytics = (s) => s.classroom.analytics;

export default classroomSlice.reducer;
