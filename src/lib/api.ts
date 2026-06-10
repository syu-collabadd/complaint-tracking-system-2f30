import { supabase } from './supabase';
import { Complaint, Comment, StatusEvent, Status, Severity, Profile } from './types';

const COMPLAINT_SELECT =
  '*, inspector:profiles!complaints_inspector_id_fkey(id, full_name, email, role), assignee:profiles!complaints_assigned_to_fkey(id, full_name, email, role)';

export interface ComplaintFilters {
  status?: Status | 'all';
  severity?: Severity | 'all';
  inspectorId?: string;
  from?: string; // ISO date
  to?: string;
  search?: string;
}

export async function listComplaints(filters: ComplaintFilters = {}): Promise<Complaint[]> {
  if (!supabase) return [];
  let q = supabase
    .from('complaints')
    .select(COMPLAINT_SELECT)
    .order('created_at', { ascending: false });
  if (filters.status && filters.status !== 'all') q = q.eq('status', filters.status);
  if (filters.severity && filters.severity !== 'all') q = q.eq('severity', filters.severity);
  if (filters.inspectorId) q = q.eq('inspector_id', filters.inspectorId);
  if (filters.from) q = q.gte('created_at', filters.from);
  if (filters.to) q = q.lte('created_at', filters.to);
  if (filters.search) q = q.or(`location.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as unknown as Complaint[];
}

export async function getComplaint(id: string): Promise<Complaint | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('complaints')
    .select(COMPLAINT_SELECT)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return (data as unknown as Complaint) ?? null;
}

export interface NewComplaintInput {
  inspector_id: string;
  category: string;
  severity: Severity;
  location: string;
  description: string;
  photo_url: string | null;
}

export async function createComplaint(input: NewComplaintInput): Promise<Complaint> {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('complaints')
    .insert({ ...input, status: 'open' })
    .select(COMPLAINT_SELECT)
    .single();
  if (error) throw error;
  // Insert initial status event
  await supabase.from('status_events').insert({
    complaint_id: data.id,
    from_status: null,
    to_status: 'open',
    changed_by: input.inspector_id,
    note: 'Complaint filed',
  });
  return data as unknown as Complaint;
}

export async function updateStatus(
  id: string,
  changedBy: string,
  toStatus: Status,
  note?: string,
): Promise<void> {
  if (!supabase) throw new Error('Supabase not configured');
  // Fetch current to record from_status
  const { data: current, error: e1 } = await supabase
    .from('complaints')
    .select('status')
    .eq('id', id)
    .single();
  if (e1) throw e1;
  const fromStatus = current?.status as Status | undefined;
  const update: Record<string, unknown> = { status: toStatus };
  if (toStatus === 'resolved') update.resolved_at = new Date().toISOString();
  const { error } = await supabase.from('complaints').update(update).eq('id', id);
  if (error) throw error;
  await supabase.from('status_events').insert({
    complaint_id: id,
    from_status: fromStatus ?? null,
    to_status: toStatus,
    changed_by: changedBy,
    note: note ?? null,
  });
}

export async function assignComplaint(
  id: string,
  assigneeId: string | null,
  changedBy: string,
): Promise<void> {
  if (!supabase) throw new Error('Supabase not configured');
  const { error } = await supabase
    .from('complaints')
    .update({ assigned_to: assigneeId })
    .eq('id', id);
  if (error) throw error;
  await supabase.from('status_events').insert({
    complaint_id: id,
    from_status: null,
    to_status: 'open',
    changed_by: changedBy,
    note: assigneeId ? 'Assigned to technician' : 'Unassigned',
  });
}

export async function listComments(complaintId: string): Promise<Comment[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('comments')
    .select('*, author:profiles!comments_author_id_fkey(id, full_name, email, role)')
    .eq('complaint_id', complaintId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as Comment[];
}

export async function addComment(
  complaintId: string,
  authorId: string,
  body: string,
): Promise<Comment> {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('comments')
    .insert({ complaint_id: complaintId, author_id: authorId, body })
    .select('*, author:profiles!comments_author_id_fkey(id, full_name, email, role)')
    .single();
  if (error) throw error;
  return data as unknown as Comment;
}

export async function listStatusEvents(complaintId: string): Promise<StatusEvent[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('status_events')
    .select('*, changer:profiles!status_events_changed_by_fkey(id, full_name, email, role)')
    .eq('complaint_id', complaintId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as StatusEvent[];
}

export async function listProfiles(role?: 'inspector' | 'admin' | 'technician'): Promise<Profile[]> {
  if (!supabase) return [];
  let q = supabase.from('profiles').select('*').order('full_name');
  if (role) q = q.eq('role', role);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as Profile[];
}

export async function uploadPhoto(file: File, inspectorId: string): Promise<string> {
  if (!supabase) throw new Error('Supabase not configured');
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const path = `${inspectorId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage
    .from('complaint-photos')
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  const { data: pub } = supabase.storage.from('complaint-photos').getPublicUrl(path);
  return pub.publicUrl;
}

export interface Metrics {
  totalOpen: number;
  totalInProgress: number;
  totalResolved: number;
  totalClosed: number;
  avgResolutionHours: number | null;
  byCategory: { category: string; count: number }[];
  bySeverity: { severity: string; count: number }[];
}

export async function computeMetrics(): Promise<Metrics> {
  if (!supabase) {
    return {
      totalOpen: 0,
      totalInProgress: 0,
      totalResolved: 0,
      totalClosed: 0,
      avgResolutionHours: null,
      byCategory: [],
      bySeverity: [],
    };
  }
  const { data, error } = await supabase.from('complaints').select('status, severity, category, created_at, resolved_at');
  if (error) throw error;
  const rows = data ?? [];
  const open = rows.filter((r) => r.status === 'open').length;
  const inProg = rows.filter((r) => r.status === 'in_progress').length;
  const resolved = rows.filter((r) => r.status === 'resolved').length;
  const closed = rows.filter((r) => r.status === 'closed').length;

  const finished = rows.filter((r) => r.resolved_at);
  let avgHours: number | null = null;
  if (finished.length) {
    const totalMs = finished.reduce((acc, r) => {
      const a = new Date(r.created_at).getTime();
      const b = new Date(r.resolved_at as string).getTime();
      return acc + (b - a);
    }, 0);
    avgHours = Math.round((totalMs / finished.length / 3_600_000) * 10) / 10;
  }

  const byCategory: Record<string, number> = {};
  const bySeverity: Record<string, number> = {};
  for (const r of rows) {
    byCategory[r.category] = (byCategory[r.category] ?? 0) + 1;
    bySeverity[r.severity] = (bySeverity[r.severity] ?? 0) + 1;
  }
  return {
    totalOpen: open,
    totalInProgress: inProg,
    totalResolved: resolved,
    totalClosed: closed,
    avgResolutionHours: avgHours,
    byCategory: Object.entries(byCategory)
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count),
    bySeverity: Object.entries(bySeverity).map(([severity, count]) => ({ severity, count })),
  };
}
