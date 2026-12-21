import Link from 'next/link';
import { CalendarClock, Gift, Home, Tag, Zap } from 'lucide-react';

export default function NotFound() {
  return (
    <div
      data-not-found="true"
      className="mx-auto max-w-4xl px-4 py-16 sm:py-24 sm:px-6 text-center space-y-8"
    >
      <div className="space-y-3">
        <span className="inline-flex items-center rounded-full border border-slate-700 bg-obsidian-900 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-pulse-amber">
          Error 404
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
          Page Not Found
        </h1>
        <p className="mx-auto max-w-xl text-sm sm:text-base text-slate-400 leading-relaxed">
          The page you tried to open has moved, been retired, or no longer exists on FateTide
          (fatetide.fun). Jump right into our latest gaming guides, live deals, and release
          trackers below.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-pulse-emerald px-5 py-2.5 text-sm font-bold text-obsidian-950 hover:bg-emerald-400 transition-colors"
        >
          <Home className="h-4 w-4" />
          Back to Home
        </Link>
        <Link
          href="/patches"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-obsidian-900 px-4 py-2.5 text-sm font-semibold text-white hover:border-pulse-emerald/60 hover:text-pulse-emerald transition-colors"
        >
          <Zap className="h-4 w-4" />
          Latest Patch Guides
        </Link>
        <Link
          href="/deals"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-obsidian-900 px-4 py-2.5 text-sm font-semibold text-white hover:border-pulse-amber/60 hover:text-pulse-amber transition-colors"
        >
          <Tag className="h-4 w-4" />
          PC Game Deals
        </Link>
        <Link
          href="/codes"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-obsidian-900 px-4 py-2.5 text-sm font-semibold text-white hover:border-pulse-cyan/60 hover:text-pulse-cyan transition-colors"
        >
          <Gift className="h-4 w-4" />
          Redeem Codes
        </Link>
        <Link
          href="/calendar"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-obsidian-900 px-4 py-2.5 text-sm font-semibold text-white hover:border-slate-500 transition-colors"
        >
          <CalendarClock className="h-4 w-4" />
          Drop Calendar
        </Link>
      </div>
    </div>
  );
}
