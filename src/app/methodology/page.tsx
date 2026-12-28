import type { Metadata } from 'next';
import { CheckCircle2, Database, FileCheck2, ShieldCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Editorial Methodology & Data Licensing',
  description:
    'How FateTide collects official public API data, verifies facts, runs automated quality gates, and transparently discloses automation.',
};

export default function MethodologyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-pulse-emerald/30 bg-pulse-emerald/10 px-3 py-1 text-xs font-semibold text-pulse-emerald">
          <ShieldCheck className="h-3.5 w-3.5" />
          Transparency &amp; Editorial Standards
        </div>
        <h1 className="text-3xl font-extrabold text-white">Editorial Methodology</h1>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          FateTide is an independent, fact-grounded media tracker at fatetide.fun. We do not publish
          fabricated author personas or unverified rumors. Every guide and briefing is tied to a
          primary official source URL and timestamp.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="card-surface p-6 space-y-3">
          <Database className="h-6 w-6 text-pulse-cyan" />
          <h2 className="text-lg font-bold text-white">1. Commercially Licensed Sources</h2>
          <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
            <li>• <strong>Steam Web API</strong>: Official developer announcements &amp; live concurrent player counts.</li>
            <li>• <strong>TVmaze API</strong>: Episode release schedules licensed under CC BY-SA 4.0 with attribution links.</li>
            <li>• <strong>CheapShark API</strong>: Real-time PC game pricing with intact official store redirects.</li>
          </ul>
        </div>

        <div className="card-surface p-6 space-y-3">
          <FileCheck2 className="h-6 w-6 text-pulse-emerald" />
          <h2 className="text-lg font-bold text-white">2. Fact-Locking &amp; Quality Gate</h2>
          <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
            <li>• Dates, prices, discounts, and player counts are rendered directly from database columns—never guessed by an LLM.</li>
            <li>• SHA-256 content hashes prevent duplicate re-publishing of the same patch announcement.</li>
            <li>• Automated briefs must score at least 65/100 on completeness and deduplication checks before going live.</li>
          </ul>
        </div>
      </div>

      <section className="card-surface p-6 space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          <CheckCircle2 className="h-5 w-5 text-pulse-emerald" />
          AI Assistance Disclosure
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Patch note briefings may use Google Gemini (structured JSON output) to organize lengthy
          official announcements into concise TL;DR bullets, categorized change tables, and FAQs.
          When an API key is unavailable, FateTide falls back to deterministic extraction directly
          from the official Steam announcement text. Every page displays its exact generation mode
          and last verification UTC timestamp in the sidebar.
        </p>
      </section>

      <section className="card-surface p-6 space-y-2.5">
        <h2 className="text-lg font-bold text-white">Contact &amp; Corrections</h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Spotted an outdated patch note, expired redeem code, or inaccurate release countdown?
          Contact the FateTide editorial team at{' '}
          <a
            href="mailto:clubarchive1@gmail.com"
            className="text-pulse-cyan underline underline-offset-2 hover:text-cyan-300"
          >
            clubarchive1@gmail.com
          </a>
          .
        </p>
      </section>
    </div>
  );
}
