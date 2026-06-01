import { createSlice } from '@reduxjs/toolkit';

const TOKEN_KEY = 'rc_token';

const initialState = {
    user: null,
    token: localStorage.getItem(TOKEN_KEY) || null,
    isAuthenticated: !!localStorage.getItem(TOKEN_KEY),
};

const userSlice = createSlice({
    name: 'user',
    initialState,
    reducers: {
        setCredentials(state, { payload }) {
            state.user = payload.user;
            state.token = payload.token;
            state.isAuthenticated = true;
            localStorage.setItem(TOKEN_KEY, payload.token);
        },
        setUser(state, { payload }) {
            state.user = payload;
        },
        logout(state) {
            state.user = null;
            state.token = null;
            state.isAuthenticated = false;
            localStorage.removeItem(TOKEN_KEY);
        },
    },
});

export const { setCredentials, setUser, logout } = userSlice.actions;

// Selectors
export const selectUser = (s) => s.user.user;
export const selectToken = (s) => s.user.token;
export const selectIsAuth = (s) => s.user.isAuthenticated;
export const selectUserRole = (s) => s.user.user?.role;

export default userSlice.reducer;
