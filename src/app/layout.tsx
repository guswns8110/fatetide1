import type { Metadata } from 'next';
import Link from 'next/link';
import { Activity, CalendarClock, Gamepad2, Gift, Rss, ShieldCheck, Tag, Tv2, Zap } from 'lucide-react';
import { HeaderSearch } from '@/components/HeaderSearch';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { PageTracker } from '@/components/PageTracker';
import { getSiteUrl } from '@/lib/slug';
import './globals.css';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'FateTide — Gaming Patch Notes, OTT Countdowns & PC Deals',
    template: '%s | FateTide',
  },
  description:
    'FateTide (fatetide.fun) is a real-time global entertainment, gaming, and streaming tracker featuring original guides, live OTT episode countdowns, and top PC game deals.',
  keywords: [
    'gaming patch notes',
    'steam update summary',
    'tv release countdown',
    'streaming schedule',
    'pc game deals',
    'cheapshark deals',
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteUrl,
    siteName: 'FateTide',
    title: 'FateTide — Live Gaming Patch Notes, OTT Countdowns & PC Deals',
    description:
      'Original gaming guides, fact-verified patch notes, live streaming episode countdowns, and top PC game deals at fatetide.fun.',
    images: [
      {
        url: `${siteUrl}/api/og?title=Live+Gaming+Patch+Notes+%26+OTT+Countdowns&badge=FATETIDE+LIVE&subtitle=fatetide.fun`,
        width: 1200,
        height: 630,
        alt: 'FateTide live tracker preview',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FateTide — Live Gaming & OTT Hub',
    description: 'Original guides, fact-verified patch notes, streaming countdowns, and PC game deals.',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon', type: 'image/png', sizes: '192x192' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    shortcut: '/icon.svg',
    apple: [{ url: '/apple-icon', sizes: '180x180', type: 'image/png' }],
  },
  alternates: {
    types: {
      'application/rss+xml': `${siteUrl}/feed.xml`,
    },
  },
};

const SITE_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      name: 'FateTide',
      url: siteUrl,
      logo: `${siteUrl}/icon`,
    },
    {
      '@type': 'WebSite',
      name: 'FateTide',
      alternateName: 'fatetide.fun',
      url: siteUrl,
      inLanguage: 'en-US',
    },
  ],
};

const NAV_ITEMS = [
  { href: '/patches', label: 'Patch Notes', icon: Zap },
  { href: '/codes', label: 'Codes', icon: Gift },
  { href: '/calendar', label: 'Drop Calendar', icon: CalendarClock },
  { href: '/deals', label: 'PC Deals', icon: Tag },
  { href: '/games', label: 'Games', icon: Gamepad2 },
  { href: '/shows', label: 'TV Shows', icon: Tv2 },
  { href: '/methodology', label: 'Methodology', icon: ShieldCheck },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8201951053340791"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-screen flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSON_LD) }}
        />
        <PageTracker />
        <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-obsidian-950/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
            <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-pulse-emerald to-pulse-cyan text-obsidian-950 shadow-lg shadow-pulse-emerald/20">
                <Activity className="h-5 w-5" strokeWidth={2.5} />
              </span>
              <div className="leading-none notranslate">
                <span className="block text-base font-bold tracking-tight text-white group-hover:text-pulse-emerald transition-colors">
                  Fate<span className="text-pulse-emerald">Tide</span>
                </span>
                <span className="block text-[10px] font-medium uppercase tracking-widest text-slate-400">
                  Live Media Hub
                </span>
              </div>
            </Link>

            <nav className="hidden lg:flex items-center gap-0.5" aria-label="Main navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-2.5 py-2 text-[13px] font-medium text-slate-300 hover:bg-slate-800/70 hover:text-white transition-colors"
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <HeaderSearch />
              <LanguageSwitcher variant="header" />
            </div>
          </div>

          <div className="flex lg:hidden items-center gap-1 overflow-x-auto border-t border-slate-800/60 px-4 py-2 no-scrollbar">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="mt-16 border-t border-slate-800/80 bg-obsidian-950/90">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
            <div className="grid gap-8 md:grid-cols-3">
              <div>
                <div className="flex items-center gap-2 text-white font-bold notranslate">
                  <Activity className="h-4 w-4 text-pulse-emerald" />
                  <span>FateTide</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  Independent, fact-verified English entertainment, gaming guides, OTT release
                  countdown, and PC deals tracker at <span className="notranslate">fatetide.fun</span>.
                </p>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Sections
                </h3>
                <ul className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-400">
                  <li><Link href="/patches" className="hover:text-white">Patch Notes</Link></li>
                  <li><Link href="/codes" className="hover:text-white">Redeem Codes</Link></li>
                  <li><Link href="/calendar" className="hover:text-white">Drop Calendar</Link></li>
                  <li><Link href="/deals" className="hover:text-white">PC Game Deals</Link></li>
                  <li><Link href="/games" className="hover:text-white">Tracked Games</Link></li>
                  <li><Link href="/shows" className="hover:text-white">Streaming Shows</Link></li>
                  <li><Link href="/search" className="hover:text-white">Search</Link></li>
                  <li><Link href="/methodology" className="hover:text-white">Methodology</Link></li>
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Data Attribution &amp; Licensing
                </h3>
                <ul className="mt-3 space-y-1.5 text-xs text-slate-400">
                  <li>
                    TV &amp; streaming schedule data provided by{' '}
                    <a
                      href="https://www.tvmaze.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-pulse-cyan underline underline-offset-2 hover:text-cyan-300"
                    >
                      TVmaze
                    </a>{' '}
                    under CC BY-SA 4.0.
                  </li>
                  <li>
                    PC game prices &amp; deal redirects powered by{' '}
                    <a
                      href="https://www.cheapshark.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-pulse-cyan underline underline-offset-2 hover:text-cyan-300"
                    >
                      CheapShark
                    </a>
                    .
                  </li>
                  <li>
                    Steam news &amp; concurrent player counts via Steam Web API. Not affiliated with
                    Valve Corporation.
                  </li>
                </ul>
              </div>
            </div>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-800/70 pt-6 text-xs text-slate-500">
              <span>© {new Date().getUTCFullYear()} <span className="notranslate">FateTide (fatetide.fun)</span>. Original guides and verified briefs link directly to official sources.</span>
              <div className="flex items-center gap-4">
                <Link href="/feed.xml" className="inline-flex items-center gap-1 hover:text-pulse-emerald">
                  <Rss className="h-3.5 w-3.5" />
                  RSS Feed
                </Link>
                <Link href="/privacy" className="hover:text-slate-300">Privacy Policy</Link>
                <Link href="/news-sitemap.xml" className="hover:text-slate-300">News Sitemap</Link>
                <Link href="/sitemap.xml" className="hover:text-slate-300">Sitemap</Link>
              </div>
            </div>
          </div>
        </footer>
        <LanguageSwitcher variant="floating" />
      </body>
    </html>
  );
}
