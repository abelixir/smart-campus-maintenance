import { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Sidebar({ open, onToggle }) {
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();

  const role = user?.role || 'reporter';
  const initials = (user?.name || 'User')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const isNavItemActive = (path) => {
    if (path.includes('?')) {
      return location.pathname + location.search === path;
    }
    return location.pathname === path;
  };

  const navItems = useMemo(() => {
    const profileItem = { label: 'Profile', to: '/profile' };

    if (role === 'reporter') {
      return [
        { label: 'Dashboard', to: '/dashboard' },
        { label: 'Submit complaint', to: '/submit-complaint' },
        { label: 'My complaints', to: '/my-complaints' },
        profileItem,
      ];
    }

    if (role === 'technician') {
      return [
        { label: 'My Tasks', to: '/dashboard' },
        profileItem,
      ];
    }

    if (role === 'supervisor') {
      return [
        { label: 'Dashboard', to: '/dashboard' },
        { label: 'Evaluation', to: '/evaluation' },
        profileItem,
      ];
    }

    // admin – single clean Admin Panel link
    return [
      { label: 'Dashboard', to: '/dashboard' },
      { label: 'Evaluation', to: '/evaluation' },
      { label: 'Admin Panel', to: '/admin' },
      profileItem,
    ];
  }, [role]);

  const handleLogout = () => {
    logout();
    if (onToggle) onToggle(false);
  };

  if (!isAuthenticated) return null;

  return (
    <>
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-800 bg-slate-950 text-slate-50 transition-transform duration-200 ease-out md:static md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo */}
        <div className="flex h-[4.5rem] shrink-0 items-center justify-between border-b border-white/10 px-5">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-500 text-white">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 21V7.5A2.5 2.5 0 0 1 5.5 5H18.5A2.5 2.5 0 0 1 21 7.5V21M9 21V13H15V21M7 9h10" />
              </svg>
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-white">CampusCare</div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">Operations</div>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => onToggle && onToggle(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-700 text-slate-300 md:hidden"
            aria-label="Close sidebar"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path strokeLinecap="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Navigation (scrollable if many items) */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <div className="mb-6 px-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Workspace</p>
            <p className="mt-1.5 text-xs font-medium capitalize text-slate-300">{role} portal</p>
          </div>

          <nav aria-label="Primary navigation" className="space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => onToggle && onToggle(false)}
                className={`group flex items-center gap-3 rounded-xl border-l-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                  isNavItemActive(item.to)
                    ? 'border-blue-400 bg-blue-500/10 text-white'
                    : 'border-transparent text-slate-400 hover:bg-white/5 hover:text-slate-100'
                }`}
              >
                <span className={`inline-flex h-1.5 w-1.5 rounded-full transition-colors ${
                  isNavItemActive(item.to) ? 'bg-blue-400' : 'bg-slate-600 group-hover:bg-slate-300'
                }`} />
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* User + Logout – always visible at bottom */}
        <div className="shrink-0 border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-white/[0.04] px-3 py-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 text-sm font-bold text-white">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user?.name || 'User'}</p>
              <p className="truncate text-[10px] uppercase tracking-[0.14em] text-slate-400">{role}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-sm font-semibold text-slate-300 transition hover:border-white/20 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
            </svg>
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {open && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => onToggle && onToggle(false)}
          className="fixed inset-0 z-30 bg-slate-950/50 md:hidden"
        />
      )}
    </>
  );
}