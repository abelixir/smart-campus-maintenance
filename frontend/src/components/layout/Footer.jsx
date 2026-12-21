import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Footer() {
  const { user } = useAuth();
  const isReporter = user?.role === 'reporter';

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          {/* Brand */}
          <div className="max-w-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 21V7.5A2.5 2.5 0 0 1 5.5 5H18.5A2.5 2.5 0 0 1 21 7.5V21M9 21V13H15V21M7 9h10" />
                </svg>
              </div>
              <div>
                <div className="text-lg font-bold text-slate-900">CampusCare</div>
                <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Smart Maintenance
                </div>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              Priority-aware campus maintenance and work order scheduling system developed for Adama Science and Technology University.
            </p>
          </div>

          {/* Links */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/" className="hover:text-slate-900 transition">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-slate-900 transition">
                  Login
                </Link>
              </li>
              {isReporter && (
                <>
                  <li>
                    <Link to="/submit-complaint" className="hover:text-slate-900 transition">
                      Submit Complaint
                    </Link>
                  </li>
                  <li>
                    <Link to="/my-complaints" className="hover:text-slate-900 transition">
                      My Complaints
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-10 border-t border-slate-200 pt-6 text-center text-sm text-slate-500">
          © 2026 CampusCare — Capstone Project, Department of Computer Science and Engineering, ASTU
        </div>
      </div>
    </footer>
  );
}