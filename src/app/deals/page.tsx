import type { Metadata } from 'next';
import { Tag } from 'lucide-react';
import { DealsExplorer } from '@/components/DealsExplorer';
import { getUniqueTopDeals } from '@/lib/db';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Best PC Game Deals Today — Live Steam & Store Discounts',
  description:
    'Search, compare, and filter top-rated PC game discounts across Steam, GOG, Epic, Fanatical, GameBillet, and more using live CheapShark pricing data.',
  alternates: {
    canonical: '/deals',
  },
};

export default function DealsPage() {
  const deals = getUniqueTopDeals(80);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-pulse-amber/30 bg-pulse-amber/10 px-3 py-1 text-xs font-semibold text-pulse-amber">
          <Tag className="h-3.5 w-3.5" />
          Live PC Store Pricing
        </div>
        <h1 className="text-3xl font-extrabold text-white">Today&apos;s Best PC Game Deals</h1>
        <p className="max-w-2xl text-sm text-slate-400">
          Click any game to compare all active store offers, official Steam info, and screenshots —
          or jump straight to the lowest-priced verified store deal.
        </p>
      </div>

      <DealsExplorer deals={deals} />
    </div>
  );
}
