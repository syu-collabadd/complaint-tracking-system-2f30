import { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { listComplaints, listProfiles } from '../lib/api';
import { Complaint, Severity, Status, STATUS_LABELS, SEVERITY_LABELS } from '../lib/types';
import { SeverityBadge, StatusBadge } from '../lib/badges';
import { Plus, Search, Filter, ChevronRight, Layers, LogOut, BarChart3, Wrench } from 'lucide-react';
import { useIsConfigured } from '../lib/auth';
import { toast } from '../components/Toaster';
import SetupGuide from './SetupGuide';
import Layout from '../components/Layout';

export default function ComplaintsListPage() {
  const { configured } = useIsConfigured();
  const { profile, role } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<Complaint[]>([]);
  const [inspectors, setInspectors] = useState<{ id: string; full_name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<Status | 'all'>('all');
  const [severityFilter, setSeverityFilter] = useState<Severity | 'all'>('all');
  const [inspectorFilter, setInspectorFilter] = useState<string>('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!configured) return;
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const [list, profs] = await Promise.all([
          listComplaints(),
          listProfiles('inspector'),
        ]);
        if (cancelled) return;
        setItems(list);
        setInspectors(profs);
      } catch (e) {
        toast('error', e instanceof Error ? e.message : 'Failed to load complaints');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [configured]);

  const filtered = useMemo(() => {
    return items.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (severityFilter !== 'all' && c.severity !== severityFilter) return false;
      if (inspectorFilter !== 'all' && c.inspector_id !== inspectorFilter) return false;
      if (from && c.created_at < from) return false;
      if (to && c.created_at > to + 'T23:59:59') return false;
      if (search) {
        const q = search.toLowerCase();
        const hay = `${c.location} ${c.description} ${c.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, statusFilter, severityFilter, inspectorFilter, from, to, search]);

  if (!configured) return <SetupGuide />;

  return (
    <Layout>
      <div className="px-4 sm:px-6 py-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Complaints</h1>
            <p className="text-sm text-slate-500 mt-1">
              {loading ? 'Loading…' : `${filtered.length} of ${items.length} complaints`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {role === 'admin' && (
              <Link to="/admin" className="btn-secondary">
                <BarChart3 className="w-4 h-4" /> Admin
              </Link>
            )}
            <Link to="/new" className="btn-primary">
              <Plus className="w-4 h-4" /> New complaint
            </Link>
          </div>
        </div>

        {/* Filters */}
        <div className="card p-4 sm:p-5 mb-5">
          <div className="flex items-center gap-2 text-slate-600 text-sm font-semibold mb-3">
            <Filter className="w-4 h-4" /> Filters
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="col-span-2 lg:col-span-2">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  className="input pl-9" placeholder="Search location, description…"
                  value={search} onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as Status | 'all')}>
              <option value="all">All statuses</option>
              {(Object.entries(STATUS_LABELS) as [Status, string][]).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
            <select className="input" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value as Severity | 'all')}>
              <option value="all">All severities</option>
              {(Object.entries(SEVERITY_LABELS) as [Severity, string][]).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
            <select className="input" value={inspectorFilter} onChange={(e) => setInspectorFilter(e.target.value)}>
              <option value="all">All inspectors</option>
              {inspectors.map((i) => <option key={i.id} value={i.id}>{i.full_name}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2 col-span-2 lg:col-span-1">
              <input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From" />
              <input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To" />
            </div>
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="card p-10 text-center text-slate-500">Loading complaints…</div>
        ) : filtered.length === 0 ? (
          <div className="card p-10 text-center">
            <p className="text-slate-600 font-semibold">No complaints found</p>
            <p className="text-sm text-slate-500 mt-1">Try adjusting your filters, or file a new complaint.</p>
            <Link to="/new" className="btn-primary mt-4 inline-flex">
              <Plus className="w-4 h-4" /> New complaint
            </Link>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block card overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold">ID</th>
                    <th className="text-left px-4 py-3 font-semibold">Category</th>
                    <th className="text-left px-4 py-3 font-semibold">Severity</th>
                    <th className="text-left px-4 py-3 font-semibold">Location</th>
                    <th className="text-left px-4 py-3 font-semibold">Status</th>
                    <th className="text-left px-4 py-3 font-semibold">Inspector</th>
                    <th className="text-left px-4 py-3 font-semibold">Assigned to</th>
                    <th className="text-left px-4 py-3 font-semibold">Date</th>
                    <th className="px-2 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => navigate(`/complaints/${c.id}`)}
                      className="hover:bg-slate-50 cursor-pointer"
                    >
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">
                        {c.id.slice(0, 8)}
                      </td>
                      <td className="px-4 py-3 font-semibold">{c.category}</td>
                      <td className="px-4 py-3"><SeverityBadge severity={c.severity} /></td>
                      <td className="px-4 py-3 text-slate-700">{c.location}</td>
                      <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                      <td className="px-4 py-3 text-slate-600">
                        {c.inspector?.full_name ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {c.assignee?.full_name ?? <span className="text-slate-400">Unassigned</span>}
                      </td>
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                        {new Date(c.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-2 py-3 text-slate-400">
                        <ChevronRight className="w-4 h-4" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden space-y-3">
              {filtered.map((c) => (
                <button
                  key={c.id}
                  onClick={() => navigate(`/complaints/${c.id}`)}
                  className="card w-full text-left p-4 active:scale-[.99] transition"
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <p className="font-semibold text-slate-900">{c.category}</p>
                    <SeverityBadge severity={c.severity} />
                  </div>
                  <p className="text-sm text-slate-600 mb-3 line-clamp-1">{c.location}</p>
                  <div className="flex items-center justify-between text-xs">
                    <StatusBadge status={c.status} />
                    <span className="text-slate-500">
                      {new Date(c.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
