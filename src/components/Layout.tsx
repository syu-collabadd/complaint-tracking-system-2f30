import { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { Layers, LogOut, BarChart3, Home } from 'lucide-react';

export default function Layout({ children }: { children: ReactNode }) {
  const { profile, role, signOut } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();

  const onSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur ring-1 ring-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-brand-600 grid place-items-center text-white">
              <Layers className="w-4 h-4" />
            </div>
            <span className="font-extrabold tracking-tight">PlyTrack</span>
          </Link>
          <nav className="flex items-center gap-1">
            <Link
              to="/"
              className={`px-3 py-1.5 rounded-md text-sm font-semibold ${loc.pathname === '/' ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <Home className="w-4 h-4 inline mr-1" /> Complaints
            </Link>
            {role === 'admin' && (
              <Link
                to="/admin"
                className={`px-3 py-1.5 rounded-md text-sm font-semibold ${loc.pathname.startsWith('/admin') ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:text-slate-900'}`}
              >
                <BarChart3 className="w-4 h-4 inline mr-1" /> Admin
              </Link>
            )}
          </nav>
          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right leading-tight">
              <p className="text-sm font-semibold text-slate-800">{profile?.full_name}</p>
              <p className="text-xs text-slate-500 capitalize">{profile?.role}</p>
            </div>
            <button
              onClick={onSignOut}
              className="btn-secondary !px-2.5 !py-2"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
