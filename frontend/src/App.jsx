// Mga route ng app. Ang mga page sa loob ng AppShell ay kailangan ng login.
import { Navigate, Route, Routes, Outlet } from "react-router-dom";
import { useUser } from "./context/UserContext.jsx";
import { AppShell } from "./components/layout/AppShell.jsx";
import Login from "./pages/auth/Login.jsx";
import Register from "./pages/auth/Register.jsx";
import ForgotPassword from "./pages/auth/ForgotPassword.jsx";
import ResetPassword from "./pages/auth/ResetPassword.jsx";
import VerifyEmail from "./pages/auth/VerifyEmail.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Library from "./pages/Library.jsx";
import Chat from "./pages/Chat.jsx";
import Quiz from "./pages/Quiz.jsx";
import Progress from "./pages/Progress.jsx";
import Settings from "./pages/Settings.jsx";
import Admin from "./pages/Admin.jsx";

// Kung walang login, ibabalik sa /login.
function RequireUser() {
  const { user, loading } = useUser();
  if (loading) return <div className="body">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

// Para sa login, register, at forgot password: kung naka-login na, diretso sa dashboard.
function RequireGuest() {
  const { user, loading } = useUser();
  if (loading) return <div className="body">Loading…</div>;
  if (user) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

// Para lang sa admin; ang ibang user ay ibinabalik sa dashboard.
function RequireAdmin() {
  const { user } = useUser();
  if (user.role !== "admin") return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<RequireGuest />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>
      <Route element={<RequireUser />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/library" element={<Library />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/quiz" element={<Quiz />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/settings" element={<Settings />} />
        <Route element={<RequireAdmin />}>
          <Route path="/admin" element={<Admin />} />
        </Route>
      </Route>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
