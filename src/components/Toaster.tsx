import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, X, Info } from 'lucide-react';

type ToastKind = 'success' | 'error' | 'info';
interface Toast { id: number; kind: ToastKind; message: string; }

let push: ((kind: ToastKind, message: string) => void) | null = null;
export function toast(kind: ToastKind, message: string) { push?.(kind, message); }

export function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);
  useEffect(() => {
    push = (kind, message) => {
      const id = Date.now() + Math.random();
      setItems((p) => [...p, { id, kind, message }]);
      setTimeout(() => setItems((p) => p.filter((t) => t.id !== id)), 4000);
    };
    return () => { push = null; };
  }, []);

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {items.map((t) => {
        const Icon = t.kind === 'success' ? CheckCircle2 : t.kind === 'error' ? AlertCircle : Info;
        const cls =
          t.kind === 'success'
            ? 'bg-emerald-50 text-emerald-900 ring-emerald-200'
            : t.kind === 'error'
            ? 'bg-red-50 text-red-900 ring-red-200'
            : 'bg-slate-50 text-slate-900 ring-slate-200';
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-lg ring-1 px-4 py-3 shadow-card min-w-[280px] max-w-sm ${cls}`}
          >
            <Icon className="w-5 h-5 shrink-0 mt-0.5" />
            <p className="text-sm font-medium flex-1">{t.message}</p>
            <button
              onClick={() => setItems((p) => p.filter((x) => x.id !== t.id))}
              className="opacity-60 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
