import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectIsAuth, selectUserRole } from './store/userSlice';
import Login from './pages/Login';
import Home from './pages/Home';
import Classroom from './pages/Classroom';
import Dashboard from './pages/Dashboard';

// ── Guard: redirect to /login if not authenticated ────────────────────────────
function PrivateRoute({ children }) {
  const isAuth = useSelector(selectIsAuth);
  return isAuth ? children : <Navigate to="/login" replace />;
}

// ── Guard: teacher-only pages ─────────────────────────────────────────────────
function TeacherRoute({ children }) {
  const isAuth = useSelector(selectIsAuth);
  const role = useSelector(selectUserRole);
  if (!isAuth) return <Navigate to="/login" replace />;
  if (role !== 'TEACHER') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/" element={
          <PrivateRoute><Home /></PrivateRoute>
        } />

        <Route path="/classroom/:id" element={
          <PrivateRoute><Classroom /></PrivateRoute>
        } />

        <Route path="/dashboard/:id" element={
          <TeacherRoute><Dashboard /></TeacherRoute>
        } />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
