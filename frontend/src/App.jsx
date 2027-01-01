import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Footer from './components/layout/Footer';
import Sidebar from './components/layout/Sidebar';
import { AuthProvider, useAuth } from './context/AuthContext';
import API_BASE_URL from './config.js';
import Admin from './pages/Admin';
import ComplaintDetails from './pages/ComplaintDetails';
import Dashboard from './pages/Dashboard';
import Evaluation from './pages/Evaluation';
import Home from './pages/Home';
import Login from './pages/Login';
import MyComplaints from './pages/MyComplaints';
import Notifications from './pages/Notifications';
import Profile from './pages/Profile';
import Register from './pages/Register';
import Setup from './pages/Setup';
import SubmitComplaint from './pages/SubmitComplaint';

const ALL_ROLES = ['reporter', 'technician', 'supervisor', 'admin'];

function AppShell() {
  const { isAuthenticated, token, user } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) return undefined;

    const load = () =>
      fetch(`${API_BASE_URL}/api/notifications`, { headers: { Authorization: `Bearer ${token}` } })
        .then((response) => response.json())
        .then((data) => setUnread(data.unread || 0))
        .catch(() => {});

    load();
    const timer = setInterval(load, 30000);
    window.addEventListener('notifications-read', load);

    return () => {
      clearInterval(timer);
      window.removeEventListener('notifications-read', load);
    };
  }, [isAuthenticated, token]);

  const isPublicRoute = ['/', '/login', '/register'].includes(location.pathname);

  // Public pages (no sidebar)
  if (!isAuthenticated || isPublicRoute) {
    return (
      <div className="min-h-screen bg-slate-100 text-slate-900">
        <div className="relative isolate min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.14),transparent_32%),linear-gradient(180deg,#f8fafc_0%,#f8fafc_100%)]">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[28rem] bg-[radial-gradient(circle_at_top,_rgba(96,165,250,0.18),transparent_55%)]" />

          <main className="relative z-10">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="*" element={<Home />} />
            </Routes>
          </main>

          <Footer />
        </div>
      </div>
    );
  }

  const page = (roles, element) => <ProtectedRoute allowedRoles={roles}>{element}</ProtectedRoute>;

  // Authenticated layout – fixed sidebar + scrollable content
  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-900">
      <Sidebar open={sidebarOpen} onToggle={setSidebarOpen} />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen((value) => !value)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100 md:hidden"
            aria-label="Toggle sidebar"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <div className="text-sm font-semibold tracking-tight text-slate-900 md:hidden">CampusCare</div>

          {user?.role === 'admin' && (
            <Link to="/setup" className="ml-auto rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm">
              Setup
            </Link>
          )}

          <Link
            to="/notifications"
            aria-label="Notifications"
            className={`relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100 ${user?.role === 'admin' ? '' : 'ml-auto'}`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5m6 0a3 3 0 1 1-6 0" />
            </svg>
            {unread > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </Link>
        </header>

        <main className="flex-1 overflow-y-auto">
          <Routes>
            <Route path="/dashboard" element={page(ALL_ROLES, <Dashboard />)} />
            <Route path="/submit-complaint" element={page(['reporter'], <SubmitComplaint />)} />
            <Route path="/my-complaints" element={page(['reporter'], <MyComplaints />)} />
            <Route path="/complaint/:id" element={page(ALL_ROLES, <ComplaintDetails />)} />
            <Route path="/notifications" element={page(ALL_ROLES, <Notifications />)} />
            <Route path="/profile" element={page(ALL_ROLES, <Profile />)} />
            <Route path="/admin" element={page(['admin'], <Admin />)} />
            <Route path="/setup" element={page(['admin'], <Setup />)} />
            <Route path="/evaluation" element={page(['supervisor', 'admin'], <Evaluation />)} />
            <Route path="*" element={<Dashboard />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;