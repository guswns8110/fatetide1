'use client';

interface AdSlotProps {
  slot: string;
  height?: number;
  className?: string;
}

/**
 * CLS-safe AdSense placeholder. Renders nothing until NEXT_PUBLIC_ADSENSE_CLIENT
 * is configured in the deployment environment.
 */
export function AdSlot({ slot, height = 90, className = '' }: AdSlotProps) {
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  if (!client) return null;

  return (
    <div
      className={`my-6 flex w-full items-center justify-center overflow-hidden rounded-xl border border-slate-800/70 bg-obsidian-900/40 ${className}`}
      style={{ minHeight: height }}
      aria-label="Advertisement"
    >
      <ins
        className="adsbygoogle"
        style={{ display: 'block', width: '100%', minHeight: height }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
