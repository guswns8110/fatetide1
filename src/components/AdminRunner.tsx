'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Play, RefreshCw } from 'lucide-react';

interface RunResponse {
  runId?: number;
  status?: string;
  itemsFetched?: number;
  articlesPublished?: number;
  articlesHeld?: number;
  articlesSkippedDuplicate?: number;
  dealsSynced?: number;
  eventsSynced?: number;
  notes?: string[];
  error?: string;
}

export function AdminRunner() {
  const router = useRouter();
  const [scope, setScope] = useState<'all' | 'steam' | 'rss' | 'deals' | 'shows' | 'codes'>('all');
  const [limit, setLimit] = useState(5);
  const [secret, setSecret] = useState('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResponse | null>(null);

  async function triggerSync() {
    setRunning(true);
    setResult(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (secret.trim()) headers['x-admin-secret'] = secret.trim();

      const res = await fetch('/api/pipeline/run', {
        method: 'POST',
        headers,
        body: JSON.stringify({ only: scope, limit }),
      });

      const data = (await res.json()) as RunResponse;
      setResult(data);
      if (res.ok) {
        router.refresh();
      }
    } catch (err) {
      setResult({ error: err instanceof Error ? err.message : String(err) });
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="card-surface p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-white">Manual Sync &amp; Auto-Publish Trigger</h2>
          <p className="text-xs text-slate-400">
            Pull fresh official Steam patch notes, CheapShark PC deals, and TVMaze schedule data right now.
          </p>
        </div>
        <button
          type="button"
          onClick={() => router.refresh()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Stats
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <select
          value={scope}
          onChange={(e) => setScope(e.target.value as 'all' | 'steam' | 'rss' | 'deals' | 'shows' | 'codes')}
          className="rounded-xl border border-slate-700 bg-obsidian-950 px-3 py-2 text-sm text-white focus:border-pulse-emerald focus:outline-none"
        >
          <option value="all">All Sources</option>
          <option value="steam">Steam Patch Notes Only</option>
          <option value="rss">Official RSS Newsrooms</option>
          <option value="deals">CheapShark Deals Only</option>
          <option value="shows">TVMaze Shows Only</option>
          <option value="codes">Redeem Codes Only</option>
        </select>

        <input
          type="number"
          min={1}
          max={25}
          value={limit}
          onChange={(e) => setLimit(Math.max(1, Math.min(25, Number(e.target.value) || 1)))}
          className="rounded-xl border border-slate-700 bg-obsidian-950 px-3 py-2 text-sm text-white focus:border-pulse-emerald focus:outline-none"
          placeholder="Max new articles"
        />

        <input
          type="password"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          className="rounded-xl border border-slate-700 bg-obsidian-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-pulse-emerald focus:outline-none"
          placeholder="Admin secret (if set)"
        />

        <button
          type="button"
          onClick={triggerSync}
          disabled={running}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-pulse-emerald px-4 py-2 text-sm font-bold text-obsidian-950 hover:bg-emerald-400 disabled:opacity-60 transition-colors"
        >
          {running ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Running...
            </>
          ) : (
            <>
              <Play className="h-4 w-4" />
              Run Sync Now
            </>
          )}
        </button>
      </div>

      {result && (
        <div
          className={`rounded-xl border p-3 text-xs ${
            result.error
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
          }`}
        >
          {result.error ? (
            <p className="font-semibold">Error: {result.error}</p>
          ) : (
            <div className="space-y-1">
              <p className="font-semibold">
                Run #{result.runId} — {result.status} (Published: {result.articlesPublished}, Held:{' '}
                {result.articlesHeld}, Duplicates skipped: {result.articlesSkippedDuplicate}, Deals:{' '}
                {result.dealsSynced}, Events: {result.eventsSynced})
              </p>
              {result.notes?.map((n, idx) => (
                <p key={idx} className="text-emerald-200/80 font-mono">{n}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
