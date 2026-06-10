import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { toast } from '../components/Toaster';
import { Layers, LogIn } from 'lucide-react';

export default function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await signIn(email, password);
    setBusy(false);
    if (error) {
      toast('error', error);
      return;
    }
    navigate('/');
  };

  return (
    <div className="min-h-full grid place-items-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="w-10 h-10 rounded-lg bg-brand-600 grid place-items-center text-white">
            <Layers className="w-5 h-5" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight">PlyTrack</span>
        </div>
        <div className="card p-7">
          <h1 className="text-xl font-bold mb-1">Sign in</h1>
          <p className="text-sm text-slate-500 mb-6">Access the inspector complaint system.</p>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input
                id="email" type="email" required autoComplete="email"
                className="input" value={email} onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <input
                id="password" type="password" required autoComplete="current-password"
                className="input" value={password} onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <button type="submit" disabled={busy} className="btn-primary w-full text-base py-3">
              <LogIn className="w-4 h-4" />
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>
        <p className="text-center text-sm text-slate-500 mt-5">
          New inspector?{' '}
          <Link to="/signup" className="text-brand-700 font-semibold hover:underline">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
