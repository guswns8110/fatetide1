'use client';

import { useEffect, useState } from 'react';
import { Clock, Radio } from 'lucide-react';

interface CountdownTimerProps {
  releaseAtUtc: string;
  compact?: boolean;
}

function formatRemaining(diffMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(diffMs / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  if (days > 0) return `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
  return `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
}

export function CountdownTimer({ releaseAtUtc, compact = false }: CountdownTimerProps) {
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [localLabel, setLocalLabel] = useState<string>('');

  const targetMs = new Date(releaseAtUtc).getTime();

  useEffect(() => {
    setNowMs(Date.now());
    const date = new Date(releaseAtUtc);
    if (!Number.isNaN(date.getTime())) {
      setLocalLabel(
        new Intl.DateTimeFormat(undefined, {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          timeZoneName: 'short',
        }).format(date)
      );
    }

    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, [releaseAtUtc]);

  if (Number.isNaN(targetMs)) {
    return <span className="text-xs text-slate-400">TBA</span>;
  }

  const diffMs = nowMs === null ? null : targetMs - nowMs;
  const hasAired = diffMs !== null && diffMs <= 0;

  if (hasAired) {
    return (
      <div className="inline-flex items-center gap-1.5 rounded-full border border-pulse-emerald/40 bg-pulse-emerald/15 px-2.5 py-1 text-xs font-semibold text-pulse-emerald">
        <Radio className="h-3.5 w-3.5" />
        <span>Aired / Available Now</span>
      </div>
    );
  }

  return (
    <div className={compact ? 'space-y-0.5' : 'space-y-1'}>
      <div className="inline-flex items-center gap-1.5 rounded-lg border border-pulse-cyan/30 bg-pulse-cyan/10 px-2.5 py-1 font-mono text-xs font-semibold text-cyan-200">
        <Clock className="h-3.5 w-3.5 text-pulse-cyan" />
        <span>{diffMs === null ? 'Loading live timer...' : formatRemaining(diffMs)}</span>
      </div>
      {!compact && localLabel && (
        <p className="text-[11px] text-slate-400">Local time: {localLabel}</p>
      )}
    </div>
  );
}
