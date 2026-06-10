import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, useIsConfigured } from '../lib/auth';
import { listComplaints, computeMetrics, listProfiles } from '../lib/api';
import { Complaint, Profile, STATUS_LABELS } from '../lib/types';
import { SeverityBadge, StatusBadge } from '../lib/badges';
import { Metrics } from '../lib/api';
import Layout from '../components/Layout';
import SetupGuide from './SetupGuide';
import { toast } from '../components/Toaster';
import { Users, BarChart3, Wrench, ChevronRight, Plus, UserPlus } from 'lucide-react';

export default function AdminPage() {
  const { configured } = useIsConfigured();
  const { role, user, profile, refreshProfile } = useAuth();

  const [items, setItems] = useState<Complaint[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [technicians, setTechnicians] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [promoteEmail, setPromoteEmail] = useState('');
  const [promoteRole, setPromoteRole] = useState<'admin' | 'technician' | 'inspector'>('technician');

  useEffect(() => {
    if (!configured) return;
    (async () => {
      try {
        setLoading(true);
        const [list, m, techs] = await Promise.all([
          listComplaints(),
          computeMetrics(),
          listProfiles('technician'),
        ]);
        setItems(list);
        setMetrics(m);
        setTechnicians(techs);
      } catch (e) {
        toast('error', e instanceof Error ? e.message : 'Failed to load admin data');
      } finally {
        setLoading(false);
      }
    })();
  }, [configured]);

  if (!configured) return <SetupGuide />;

  // Promote self to admin if no admins exist yet
  const onClaimAdmin = async () => {
    if (!user) return;
    const { supabase } = await import('../lib/supabase');
    if (!supabase) return;
    const { error } = await supabase
      .from('profiles')
      .update({ role: 'admin' })
      .eq('id', user.id);
    if (error) { toast('error', error.message); return; }
    toast('success', 'You are now an admin. Reloading…');
    await refreshProfile();
    setTimeout(() => window.location.reload(), 600);
  };

  if (role !== 'admin') {
    return (
      <Layout>
        <div className="max-w-xl mx-auto p-8 text-center">
          <h1 className="text-xl font-bold mb-2">Admin access required</h1>
          <p className="text-slate-600 mb-5">
            You are signed in as <b>{profile?.email}</b> with role <b>{role}</b>.
          </p>
          {role === 'inspector' && (
            <div className="card p-5 text-left">
              <p className="text-sm text-slate-600 mb-3">
                <b>First admin setup.</b> If no admin exists yet, claim admin for your own account:
              </p>
              <button onClick={onClaimAdmin} className="btn-primary">
                Claim admin for my account
              </button>
            </div>
          )}
        </div>
      </Layout>
    );
  }

  const onPromote = async (e: React.FormEvent) => {
    e.preventDefault();
    const { supabase } = await import('../lib/supabase');
    if (!supabase || !promoteEmail) return;
    const { error } = await supabase
      .from('profiles')
      .update({ role: promoteRole })
      .eq('email', promoteEmail);
    if (error) { toast('error', error.message); return; }
    toast('success', `Set ${promoteEmail} to ${promoteRole}`);
    setPromoteEmail('');
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2">
              <BarChart3 className="w-7 h-7 text-brand-600" /> Admin dashboard
            </h1>
            <p className="text-sm text-slate-500 mt-1">Assign work, change status, monitor resolution.</p>
          </div>
          <Link to="/" className="btn-secondary">Back to complaints</Link>
        </div>

        {loading || !metrics ? (
          <div className="card p-10 text-center text-slate-500">Loading metrics…</div>
        ) : (
          <>
            {/* Metric tiles */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
              <Metric label="Open" value={metrics.totalOpen} accent="bg-blue-50 text-blue-700" />
              <Metric label="In progress" value={metrics.totalInProgress} accent="bg-amber-50 text-amber-700" />
              <Metric label="Resolved" value={metrics.totalResolved} accent="bg-emerald-50 text-emerald-700" />
              <Metric label="Closed" value={metrics.totalClosed} accent="bg-slate-100 text-slate-600" />
            </div>

            <div className="grid lg:grid-cols-3 gap-5">
              {/* Resolution time + by category */}
              <div className="card p-5 lg:col-span-2">
                <h3 className="text-sm font-bold text-slate-700 mb-3">Summary</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-slate-500">Average resolution time</p>
                    <p className="text-3xl font-extrabold text-slate-900 mt-1">
                      {metrics.avgResolutionHours == null ? '—' : `${metrics.avgResolutionHours}h`}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">Across all resolved complaints</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Total complaints</p>
                    <p className="text-3xl font-extrabold text-slate-900 mt-1">
                      {items.length}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">All-time</p>
                  </div>
                </div>

                <div className="mt-6">
                  <p className="text-xs text-slate-500 mb-2">By category</p>
                  {metrics.byCategory.length === 0 ? (
                    <p className="text-sm text-slate-500">No data yet.</p>
                  ) : (
                    <ul className="space-y-2">
                      {metrics.byCategory.map((row: { category: string; count: number }) => {
                        const max = Math.max(...metrics.byCategory.map((r: { count: number }) => r.count));
                        const pct = Math.round((row.count / max) * 100);
                        return (
                          <li key={row.category}>
                            <div className="flex items-center justify-between text-sm mb-1">
                              <span className="text-slate-700 font-medium">{row.category}</span>
                              <span className="text-slate-500 font-mono">{row.count}</span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                              <div className="h-full bg-brand-500" style={{ width: `${pct}%` }} />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>

              {/* Technicians + promote */}
              <div className="space-y-5">
                <div className="card p-5">
                  <h3 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-1.5">
                    <Wrench className="w-4 h-4" /> Technicians ({technicians.length})
                  </h3>
                  {technicians.length === 0 ? (
                    <p className="text-sm text-slate-500">No technicians yet. Promote a user below.</p>
                  ) : (
                    <ul className="space-y-2">
                      {technicians.map((t) => (
                        <li key={t.id} className="flex items-center gap-2 text-sm">
                          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 text-white grid place-items-center text-xs font-bold">
                            {t.full_name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-slate-800 truncate">{t.full_name}</p>
                            <p className="text-xs text-slate-500 truncate">{t.email}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="card p-5">
                  <h3 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-1.5">
                    <UserPlus className="w-4 h-4" /> Set user role
                  </h3>
                  <form onSubmit={onPromote} className="space-y-2">
                    <input
                      type="email" required placeholder="user@example.com"
                      className="input" value={promoteEmail} onChange={(e) => setPromoteEmail(e.target.value)}
                    />
                    <select
                      className="input" value={promoteRole}
                      onChange={(e) => setPromoteRole(e.target.value as 'admin' | 'technician' | 'inspector')}
                    >
                      <option value="inspector">Inspector</option>
                      <option value="technician">Technician</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button type="submit" className="btn-primary w-full">Set role</button>
                  </form>
                </div>
              </div>
            </div>

            {/* Recent complaints */}
            <div className="card mt-5 overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-700">Recent complaints</h3>
                <Link to="/" className="text-sm text-brand-700 font-semibold hover:underline">View all →</Link>
              </div>
              <ul className="divide-y divide-slate-100">
                {items.slice(0, 8).map((c) => (
                  <li key={c.id}>
                    <Link
                      to={`/complaints/${c.id}`}
                      className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="font-semibold text-slate-900 truncate">{c.category}</span>
                          <SeverityBadge severity={c.severity} />
                        </div>
                        <p className="text-xs text-slate-500 truncate">
                          {c.location} · {c.inspector?.full_name ?? '—'}
                        </p>
                      </div>
                      <StatusBadge status={c.status} />
                      <span className="text-xs text-slate-400 whitespace-nowrap hidden sm:inline">
                        {new Date(c.created_at).toLocaleDateString()}
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </Link>
                  </li>
                ))}
                {items.length === 0 && (
                  <li className="px-5 py-10 text-center text-sm text-slate-500">No complaints yet.</li>
                )}
              </ul>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}

function Metric({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">{label}</p>
      <p className={`text-3xl font-extrabold mt-1 ${accent.split(' ')[1]}`}>{value}</p>
    </div>
  );
}
