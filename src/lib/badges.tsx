import { Severity, Status } from './types';
import {
  AlertTriangle,
  AlertOctagon,
  CircleDot,
  CircleCheck,
  CheckCircle2,
  CircleDashed,
  Clock,
  XCircle,
} from 'lucide-react';

export function SeverityBadge({ severity }: { severity: Severity }) {
  const map: Record<Severity, { label: string; cls: string; Icon: typeof AlertTriangle }> = {
    low: { label: 'Low', cls: 'bg-slate-100 text-slate-700 ring-slate-200', Icon: CircleDot },
    medium: { label: 'Medium', cls: 'bg-amber-50 text-amber-800 ring-amber-200', Icon: AlertTriangle },
    high: { label: 'High', cls: 'bg-orange-50 text-orange-800 ring-orange-200', Icon: AlertOctagon },
    critical: { label: 'Critical', cls: 'bg-red-100 text-red-800 ring-red-300', Icon: AlertOctagon },
  };
  const { label, cls, Icon } = map[severity];
  return (
    <span className={`badge ring-1 ring-inset ${cls}`}>
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
  );
}

export function StatusBadge({ status }: { status: Status }) {
  const map: Record<Status, { label: string; cls: string; Icon: typeof CircleDashed }> = {
    open: { label: 'Open', cls: 'bg-blue-50 text-blue-800 ring-blue-200', Icon: CircleDashed },
    in_progress: { label: 'In progress', cls: 'bg-amber-50 text-amber-800 ring-amber-200', Icon: Clock },
    resolved: { label: 'Resolved', cls: 'bg-emerald-50 text-emerald-800 ring-emerald-200', Icon: CheckCircle2 },
    closed: { label: 'Closed', cls: 'bg-slate-100 text-slate-600 ring-slate-200', Icon: XCircle },
  };
  const { label, cls, Icon } = map[status];
  return (
    <span className={`badge ring-1 ring-inset ${cls}`}>
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
  );
}
