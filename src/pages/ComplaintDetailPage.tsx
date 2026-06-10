import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth, useIsConfigured } from '../lib/auth';
import { supabase } from '../lib/supabase';
import {
  getComplaint, listComments, addComment, listStatusEvents,
  updateStatus, assignComplaint, listProfiles,
} from '../lib/api';
import { Complaint, Comment, StatusEvent, Status, STATUS_LABELS, Profile } from '../lib/types';
import { SeverityBadge, StatusBadge } from '../lib/badges';
import { toast } from '../components/Toaster';
import Layout from '../components/Layout';
import SetupGuide from './SetupGuide';
import {
  ArrowLeft, MapPin, Tag, Calendar, User, Send, MessageSquare, X, ChevronRight,
  UserPlus, Image as ImageIcon, Activity,
} from 'lucide-react';

export default function ComplaintDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { configured } = useIsConfigured();
  const { user, profile, role } = useAuth();
  const navigate = useNavigate();

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [events, setEvents] = useState<StatusEvent[]>([]);
  const [technicians, setTechnicians] = useState<Profile[]>([]);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const commentsEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!configured || !id) return;
    let cancelled = false;
    (async () => {
      try {
        const [c, cm, ev, techs] = await Promise.all([
          getComplaint(id),
          listComments(id),
          listStatusEvents(id),
          role === 'admin' ? listProfiles('technician') : Promise.resolve([] as Profile[]),
        ]);
        if (cancelled) return;
        if (!c) {
          toast('error', 'Complaint not found');
          navigate('/');
          return;
        }
        setComplaint(c);
        setComments(cm);
        setEvents(ev);
        setTechnicians(techs);
      } catch (e) {
        toast('error', e instanceof Error ? e.message : 'Failed to load');
      }
    })();
    return () => { cancelled = true; };
  }, [configured, id, role, navigate]);

  useEffect(() => {
    if (lightbox) {
      const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setLightbox(null); };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }
  }, [lightbox]);

  if (!configured) return <SetupGuide />;
  if (!complaint || !user) return <Layout><div className="p-10 text-center text-slate-500">Loading…</div></Layout>;

  const canUpdateStatus = role === 'admin' || (role === 'technician' && complaint.assigned_to === user.id);
  const canAssign = role === 'admin';

  const onStatusChange = async (s: Status) => {
    if (!complaint) return;
    setBusy(true);
    try {
      await updateStatus(complaint.id, user.id, s);
      const [c, ev] = await Promise.all([getComplaint(complaint.id), listStatusEvents(complaint.id)]);
      setComplaint(c);
      setEvents(ev);
      toast('success', `Status set to ${STATUS_LABELS[s]}`);
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to update status');
    } finally {
      setBusy(false);
    }
  };

  const onAssign = async (assigneeId: string) => {
    if (!complaint) return;
    setBusy(true);
    try {
      await assignComplaint(complaint.id, assigneeId || null, user.id);
      const [c, ev] = await Promise.all([getComplaint(complaint.id), listStatusEvents(complaint.id)]);
      setComplaint(c);
      setEvents(ev);
      toast('success', assigneeId ? 'Assigned' : 'Unassigned');
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to assign');
    } finally {
      setBusy(false);
    }
  };

  const onAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint || !comment.trim()) return;
    setBusy(true);
    try {
      const c = await addComment(complaint.id, user.id, comment.trim());
      setComments((p) => [...p, c]);
      setComment('');
      setTimeout(() => commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to post comment');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        <Link to="/" className="btn-secondary mb-5">
          <ArrowLeft className="w-4 h-4" /> Back to list
        </Link>

        <div className="grid lg:grid-cols-3 gap-5">
          {/* Main column */}
          <div className="lg:col-span-2 space-y-5">
            <div className="card p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                <div>
                  <p className="text-xs text-slate-500 font-mono mb-1">#{complaint.id.slice(0, 8)}</p>
                  <h1 className="text-2xl font-extrabold tracking-tight">{complaint.category}</h1>
                </div>
                <div className="flex flex-wrap gap-2">
                  <SeverityBadge severity={complaint.severity} />
                  <StatusBadge status={complaint.status} />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 mt-4 text-sm">
                <Meta icon={<MapPin className="w-4 h-4" />} label="Location" value={complaint.location} />
                <Meta icon={<Tag className="w-4 h-4" />} label="Category" value={complaint.category} />
                <Meta icon={<User className="w-4 h-4" />} label="Inspector" value={complaint.inspector?.full_name ?? '—'} />
                <Meta icon={<UserPlus className="w-4 h-4" />} label="Assigned to" value={complaint.assignee?.full_name ?? 'Unassigned'} />
                <Meta
                  icon={<Calendar className="w-4 h-4" />} label="Filed"
                  value={new Date(complaint.created_at).toLocaleString()}
                />
                {complaint.resolved_at && (
                  <Meta
                    icon={<Calendar className="w-4 h-4" />} label="Resolved"
                    value={new Date(complaint.resolved_at).toLocaleString()}
                  />
                )}
              </div>

              <div className="mt-5">
                <h3 className="text-sm font-semibold text-slate-700 mb-2">Description</h3>
                <p className="text-slate-800 whitespace-pre-wrap leading-relaxed">{complaint.description}</p>
              </div>

              {complaint.photo_url && (
                <div className="mt-5">
                  <h3 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4" /> Photo evidence
                  </h3>
                  <button
                    onClick={() => setLightbox(complaint.photo_url)}
                    className="block rounded-lg overflow-hidden ring-1 ring-slate-200 hover:ring-brand-300 transition"
                  >
                    <img src={complaint.photo_url} alt="complaint evidence" className="max-h-96 w-full object-cover" />
                  </button>
                </div>
              )}
            </div>

            {/* Comments */}
            <div className="card p-6">
              <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
                <MessageSquare className="w-5 h-5 text-slate-500" /> Comments ({comments.length})
              </h2>

              <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                {comments.length === 0 && (
                  <p className="text-sm text-slate-500 text-center py-6">No comments yet.</p>
                )}
                {comments.map((c) => (
                  <div key={c.id} className="flex gap-3">
                    <Avatar name={c.author?.full_name} />
                    <div className="flex-1">
                      <div className="flex items-baseline gap-2">
                        <p className="text-sm font-semibold text-slate-800">{c.author?.full_name ?? 'Unknown'}</p>
                        <p className="text-xs text-slate-500">{new Date(c.created_at).toLocaleString()}</p>
                      </div>
                      <p className="text-sm text-slate-700 mt-0.5 whitespace-pre-wrap">{c.body}</p>
                    </div>
                  </div>
                ))}
                <div ref={commentsEndRef} />
              </div>

              <form onSubmit={onAddComment} className="mt-4 flex items-start gap-2">
                <Avatar name={profile?.full_name} small />
                <textarea
                  rows={2} className="input flex-1" placeholder="Write a comment…"
                  value={comment} onChange={(e) => setComment(e.target.value)}
                />
                <button type="submit" disabled={busy || !comment.trim()} className="btn-primary self-stretch">
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-5">
            {/* Status controls */}
            {canUpdateStatus && (
              <div className="card p-5">
                <h3 className="text-sm font-bold text-slate-700 mb-3">Update status</h3>
                <div className="grid grid-cols-2 gap-2">
                  {(['open', 'in_progress', 'resolved', 'closed'] as Status[]).map((s) => {
                    const active = complaint.status === s;
                    return (
                      <button
                        key={s} disabled={busy || active} onClick={() => onStatusChange(s)}
                        className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                          active
                            ? 'bg-brand-600 text-white'
                            : 'bg-white ring-1 ring-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {STATUS_LABELS[s]}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Assignment */}
            {canAssign && (
              <div className="card p-5">
                <h3 className="text-sm font-bold text-slate-700 mb-3">Assign technician</h3>
                <select
                  className="input"
                  value={complaint.assigned_to ?? ''}
                  disabled={busy}
                  onChange={(e) => onAssign(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {technicians.map((t) => (
                    <option key={t.id} value={t.id}>{t.full_name}</option>
                  ))}
                </select>
                {technicians.length === 0 && (
                  <p className="text-xs text-amber-700 mt-2">
                    No technicians yet. In Supabase, set a user's role to <code>technician</code> in the profiles table.
                  </p>
                )}
              </div>
            )}

            {/* Timeline */}
            <div className="card p-5">
              <h3 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-1.5">
                <Activity className="w-4 h-4" /> Status timeline
              </h3>
              <ol className="relative border-l-2 border-slate-200 ml-2 space-y-4 pl-4">
                {events.map((e) => (
                  <li key={e.id} className="relative">
                    <span className="absolute -left-[22px] top-1 w-3 h-3 rounded-full bg-brand-500 ring-2 ring-white" />
                    <p className="text-sm">
                      <span className="font-semibold">{e.changer?.full_name ?? 'System'}</span>{' '}
                      {e.from_status ? <>changed <StatusBadge status={e.from_status} /> → </> : 'set status to '}
                      <StatusBadge status={e.to_status} />
                    </p>
                    {e.note && <p className="text-sm text-slate-600 mt-0.5">{e.note}</p>}
                    <p className="text-xs text-slate-500 mt-0.5">{new Date(e.created_at).toLocaleString()}</p>
                  </li>
                ))}
                {events.length === 0 && <p className="text-sm text-slate-500">No activity yet.</p>}
              </ol>
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 bg-slate-900/80 grid place-items-center p-4 cursor-zoom-out"
        >
          <button
            className="absolute top-4 right-4 rounded-full bg-white/10 hover:bg-white/20 p-2 text-white"
            onClick={(e) => { e.stopPropagation(); setLightbox(null); }}
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightbox}
            alt="full size"
            className="max-h-[90vh] max-w-[90vw] rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </Layout>
  );
}

function Meta({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <span className="text-slate-400 mt-0.5">{icon}</span>
      <div className="leading-tight">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="text-sm font-semibold text-slate-800">{value}</p>
      </div>
    </div>
  );
}

function Avatar({ name, small }: { name?: string; small?: boolean }) {
  const initials = (name ?? '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const size = small ? 'w-8 h-8 text-xs' : 'w-9 h-9 text-sm';
  return (
    <div className={`${size} rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white grid place-items-center font-semibold shrink-0`}>
      {initials}
    </div>
  );
}
