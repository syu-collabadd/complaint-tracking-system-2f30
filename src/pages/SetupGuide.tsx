import { useState } from 'react';
import { Database, ExternalLink, Copy, Check, FileCode } from 'lucide-react';

export default function SetupGuide() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText('VITE_SUPABASE_URL=\nVITE_SUPABASE_ANON_KEY=');
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="min-h-full px-4 py-10">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-10 h-10 rounded-lg bg-brand-600 grid place-items-center text-white">
            <Database className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Connect Supabase</h1>
        </div>
        <p className="text-slate-600 mb-7">
          PlyTrack needs Supabase to store complaints, photos, and user accounts. Setup takes about 3 minutes.
        </p>

        <ol className="space-y-5">
          <Step n={1} title="Create a free Supabase project">
            <p>Go to <a className="text-brand-700 font-semibold hover:underline" href="https://supabase.com" target="_blank" rel="noreferrer">supabase.com <ExternalLink className="inline w-3 h-3" /></a> and start a new project (free tier is fine).</p>
          </Step>

          <Step n={2} title="Run the schema">
            <p>Open the <b>SQL Editor</b> in Supabase, paste the contents of <code className="bg-slate-100 px-1.5 py-0.5 rounded text-sm font-mono">schema.sql</code> from this repo, and run it. This creates the tables, RLS policies, and storage bucket.</p>
          </Step>

          <Step n={3} title="Copy your API keys">
            <p>In Supabase, go to <b>Project Settings → API</b> and copy these two values:</p>
            <ul className="list-disc list-inside text-sm text-slate-600 mt-2 space-y-1">
              <li><b>Project URL</b> — looks like <code className="text-xs">https://abcxyz.supabase.co</code></li>
              <li><b>anon public key</b> — a long JWT-shaped string</li>
            </ul>
          </Step>

          <Step n={4} title="Add them to this app">
            <p>Paste them into <code className="bg-slate-100 px-1.5 py-0.5 rounded text-sm font-mono">.env.local</code> in the project root:</p>
            <div className="relative mt-2">
              <pre className="bg-slate-900 text-slate-100 text-sm rounded-lg p-4 font-mono overflow-x-auto">
{`VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJI...`}
              </pre>
              <button
                onClick={copy}
                className="absolute top-2 right-2 text-xs bg-white/10 hover:bg-white/20 text-white rounded px-2 py-1"
              >
                {copied ? <><Check className="w-3 h-3 inline" /> Copied</> : <><Copy className="w-3 h-3 inline" /> Copy</>}
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-2">Then rebuild the app (or restart the dev server). The page will reload automatically when keys are detected.</p>
          </Step>

          <Step n={5} title="Sign up and claim admin">
            <p>Create your first account via the sign-up screen. After signing in, visit <b>/admin</b> and click <b>Claim admin for my account</b> to unlock assignment and metrics.</p>
          </Step>
        </ol>

        <div className="card p-4 mt-8 bg-slate-50">
          <p className="text-sm text-slate-600">
            <b>Need the schema file?</b> It's at <code className="font-mono text-xs bg-white px-1.5 py-0.5 rounded">schema.sql</code> in the repo root.
            <a
              href="https://github.com"
              className="text-brand-700 font-semibold hover:underline ml-1"
            >
              <FileCode className="inline w-3 h-3" /> View on GitHub
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="card p-5">
      <div className="flex items-start gap-3">
        <span className="shrink-0 w-8 h-8 rounded-full bg-brand-600 text-white grid place-items-center font-bold text-sm">{n}</span>
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-slate-900 mb-1">{title}</h3>
          <div className="text-sm text-slate-600">{children}</div>
        </div>
      </div>
    </li>
  );
}
