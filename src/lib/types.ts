export type Severity = 'low' | 'medium' | 'high' | 'critical';
export type Status = 'open' | 'in_progress' | 'resolved' | 'closed';
export type UserRole = 'inspector' | 'admin' | 'technician';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  created_at: string;
}

export interface Complaint {
  id: string;
  inspector_id: string;
  category: string;
  severity: Severity;
  location: string;
  description: string;
  photo_url: string | null;
  status: Status;
  assigned_to: string | null;
  created_at: string;
  resolved_at: string | null;
  inspector?: Profile;
  assignee?: Profile | null;
}

export interface Comment {
  id: string;
  complaint_id: string;
  author_id: string;
  body: string;
  created_at: string;
  author?: Profile;
}

export interface StatusEvent {
  id: string;
  complaint_id: string;
  from_status: Status | null;
  to_status: Status;
  changed_by: string;
  note: string | null;
  created_at: string;
  changer?: Profile;
}

export const CATEGORIES = [
  'Surface defect',
  'Dimensional issue',
  'Delamination',
  'Moisture damage',
  'Core gap',
  'Glue failure',
  'Veneer crack',
  'Warp/bow',
  'Other',
] as const;

export const SEVERITY_LABELS: Record<Severity, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

export const STATUS_LABELS: Record<Status, string> = {
  open: 'Open',
  in_progress: 'In progress',
  resolved: 'Resolved',
  closed: 'Closed',
};
