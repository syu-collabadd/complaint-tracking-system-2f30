import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { CATEGORIES, Severity } from '../lib/types';
import { createComplaint, uploadPhoto } from '../lib/api';
import { toast } from '../components/Toaster';
import { ArrowLeft, Camera, Send } from 'lucide-react';

export default function NewComplaintPage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [category, setCategory] = useState('');
  const [severity, setSeverity] = useState<Severity>('medium');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onFileChange = (f: File | null) => {
    setFile(f);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(f ? URL.createObjectURL(f) : null);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!category) {
      toast('error', 'Please choose a defect category');
      return;
    }
    setBusy(true);
    try {
      let photo_url: string | null = null;
      if (file) photo_url = await uploadPhoto(file, user.id);
      const c = await createComplaint({
        inspector_id: user.id,
        category,
        severity,
        location: location.trim(),
        description: description.trim(),
        photo_url,
      });
      toast('success', 'Complaint submitted');
      navigate(`/complaints/${c.id}`);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to submit');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-24">
      <button onClick={() => navigate(-1)} className="btn-secondary mb-5">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight">New complaint</h1>
        <p className="text-sm text-slate-500 mt-1">
          Filing as <span className="font-semibold text-slate-700">{profile?.full_name ?? 'inspector'}</span>
        </p>

        <form onSubmit={onSubmit} className="mt-7 space-y-6">
          <div>
            <label className="label">Defect category *</label>
            <select
              required className="input"
              value={category} onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Select a category…</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div>
            <label className="label">Severity *</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['low', 'medium', 'high', 'critical'] as Severity[]).map((s) => {
                const active = severity === s;
                const cls = {
                  low: 'ring-slate-300 bg-slate-50 text-slate-800',
                  medium: 'ring-amber-300 bg-amber-50 text-amber-800',
                  high: 'ring-orange-300 bg-orange-50 text-orange-800',
                  critical: 'ring-red-400 bg-red-100 text-red-800',
                }[s];
                return (
                  <button
                    key={s} type="button"
                    onClick={() => setSeverity(s)}
                    className={`rounded-lg ring-2 px-3 py-3 text-sm font-semibold capitalize transition ${active ? cls + ' ring-4' : 'ring-slate-200 bg-white text-slate-500'}`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="location">Production line / location *</label>
            <input
              id="location" type="text" required
              className="input" placeholder="e.g. Line 3 — Press 2"
              value={location} onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          <div>
            <label className="label" htmlFor="description">Description *</label>
            <textarea
              id="description" required rows={5}
              className="input"
              placeholder="Describe the defect, when it was observed, and any batch info…"
              value={description} onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <label className="label">Photo evidence</label>
            <label className="block rounded-lg border-2 border-dashed border-slate-200 hover:border-brand-400 transition cursor-pointer p-5 text-center bg-slate-50">
              {preview ? (
                <img src={preview} alt="preview" className="max-h-56 mx-auto rounded-md" />
              ) : (
                <div className="text-slate-500 text-sm">
                  <Camera className="w-7 h-7 mx-auto mb-2 text-slate-400" />
                  Tap to attach a photo
                </div>
              )}
              <input
                type="file" accept="image/*" capture="environment" className="hidden"
                onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
              />
            </label>
            {file && (
              <button
                type="button"
                onClick={() => onFileChange(null)}
                className="text-xs text-slate-500 hover:text-red-600 mt-2"
              >
                Remove photo
              </button>
            )}
          </div>

          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-primary text-base py-3">
              <Send className="w-4 h-4" />
              {busy ? 'Submitting…' : 'Submit complaint'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
