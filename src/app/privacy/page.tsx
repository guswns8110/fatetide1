import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'FateTide (fatetide.fun) privacy policy covering anonymous analytics, cookies, third-party links, advertising partners, and data practices.',
  alternates: {
    canonical: '/privacy',
  },
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-pulse-emerald/30 bg-pulse-emerald/10 px-3 py-1 text-xs font-semibold text-pulse-emerald">
          <ShieldCheck className="h-3.5 w-3.5" />
          Privacy &amp; Data Practices
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
          Privacy Policy
        </h1>
        <p className="text-xs text-slate-400">
          Effective date: December 21, 2026 · Website: https://fatetide.fun
        </p>
      </div>

      <article className="card-surface p-6 sm:p-8 space-y-7 text-sm text-slate-300 leading-relaxed">
        <section className="space-y-2.5">
          <h2 className="text-lg font-bold text-white">1. Overview &amp; Scope</h2>
          <p>
            FateTide (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;the site&rdquo;) operates{' '}
            <strong className="text-white">fatetide.fun</strong> as a real-time gaming, entertainment,
            streaming countdown, and PC deals tracker. This Privacy Policy explains what limited
            technical information is processed when you browse FateTide and how third-party services
            linked from our pages handle data.
          </p>
          <p>
            We do not require public account registration, and we do not sell personal information
            to third parties.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-lg font-bold text-white">2. Information We Collect</h2>
          <p>
            To understand which guides, deals, and countdown pages are most useful, FateTide records
            anonymous, aggregated usage metrics when you visit public pages:
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-slate-300">
            <li>Page path and page title (for example, which guide or deal hub was viewed)</li>
            <li>General device metadata derived from browser headers (browser family, OS, device type)</li>
            <li>Country-level approximate location provided by network edge headers (no exact GPS or street address)</li>
            <li>Referring domain and on-site search terms entered on <code className="text-xs text-pulse-cyan">/search</code></li>
            <li>Randomly generated anonymous session/visitor identifiers stored in your browser</li>
          </ul>
          <p className="text-xs text-slate-400">
            We do not store your name, email address, payment details, or full IP address inside our
            site analytics database.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-lg font-bold text-white">3. Cookies, Local Storage &amp; Advertising</h2>
          <p>
            FateTide uses lightweight browser storage keys (<code className="text-xs text-pulse-cyan">ft_vid</code>{' '}
            and <code className="text-xs text-pulse-cyan">ft_sid</code>) solely to distinguish unique
            visits from page reloads in our aggregate analytics. Administrator login cookies are set
            only when an authorized site administrator signs into the private admin panel.
          </p>
          <p>
            If FateTide displays third-party advertisements (such as Google AdSense) in the future,
            advertising vendors may use cookies to serve ads based on your prior visits to this or
            other websites. You may opt out of personalized advertising by visiting{' '}
            <a
              href="https://adssettings.google.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-pulse-cyan underline underline-offset-2 hover:text-cyan-300"
            >
              Google Ads Settings
            </a>{' '}
            or managing cookie permissions directly in your browser.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-lg font-bold text-white">4. Third-Party Services &amp; Outbound Links</h2>
          <p>
            FateTide uses trusted infrastructure and public media APIs to operate the site,
            including Vercel (hosting), Upstash Redis (aggregate analytics storage), Steam Web API
            (official game details and patch feeds), TVmaze (streaming schedules under CC BY-SA 4.0),
            and CheapShark (PC game price comparisons and deal redirects).
          </p>
          <p>
            Our articles and deal pages link directly to external official websites and digital game
            storefronts. When you click an outbound link, the destination website&rsquo;s own privacy
            policy and terms apply.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-lg font-bold text-white">5. Children&rsquo;s Privacy</h2>
          <p>
            FateTide is intended for a general gaming and entertainment audience and does not
            knowingly collect personal information from children under 13 years of age.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-lg font-bold text-white">6. Policy Updates &amp; Contact</h2>
          <p>
            We may update this Privacy Policy as FateTide adds new features or advertising
            integrations. Any changes will be posted on this page with an updated effective date.
          </p>
          <p>
            For questions regarding privacy practices, data attribution, or content corrections,
            please review our{' '}
            <Link href="/methodology" className="text-pulse-emerald underline underline-offset-2 hover:text-emerald-300">
              Editorial Methodology
            </Link>{' '}
            page or email us directly at{' '}
            <a
              href="mailto:clubarchive1@gmail.com"
              className="text-pulse-cyan underline underline-offset-2 hover:text-cyan-300"
            >
              clubarchive1@gmail.com
            </a>
            .
          </p>
        </section>
      </article>
    </div>
  );
}
