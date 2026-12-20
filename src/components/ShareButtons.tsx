'use client';

import { useEffect, useState } from 'react';
import { Check, Link2, Share2 } from 'lucide-react';

interface ShareButtonsProps {
  url: string;
  title: string;
  summary?: string;
  compact?: boolean;
}

export function ShareButtons({ url, title, summary, compact = false }: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  }, []);

  async function handleCopy() {
    const shareUrl = url || (typeof window !== 'undefined' ? window.location.href : '');
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  async function handleNativeShare() {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return;
    try {
      await navigator.share({
        title,
        text: summary || title,
        url,
      });
    } catch {
      // User cancelled share sheet
    }
  }

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);
  const xShareUrl = `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`;
  const redditShareUrl = `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`;

  const btnBase = compact
    ? 'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap'
    : 'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap';

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Share this page">
      {!compact && (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
          <Share2 className="h-3.5 w-3.5" />
          Share
        </span>
      )}

      <button
        type="button"
        onClick={handleCopy}
        className={`${btnBase} ${
          copied
            ? 'bg-pulse-emerald text-obsidian-950'
            : 'border border-slate-700/80 bg-obsidian-900 text-slate-200 hover:border-pulse-emerald hover:text-pulse-emerald'
        }`}
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5" />
            Copied!
          </>
        ) : (
          <>
            <Link2 className="h-3.5 w-3.5" />
            Copy Link
          </>
        )}
      </button>

      <a
        href={xShareUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`${btnBase} border border-slate-700/80 bg-obsidian-900 text-slate-200 hover:border-white hover:text-white`}
      >
        <span>X</span>
      </a>

      <a
        href={redditShareUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`${btnBase} border border-slate-700/80 bg-obsidian-900 text-slate-200 hover:border-orange-400 hover:text-orange-300`}
      >
        <span>Reddit</span>
      </a>

      {canNativeShare && (
        <button
          type="button"
          onClick={handleNativeShare}
          className={`${btnBase} border border-pulse-cyan/40 bg-pulse-cyan/10 text-cyan-200 hover:bg-pulse-cyan hover:text-obsidian-950`}
        >
          <Share2 className="h-3.5 w-3.5" />
          Share
        </button>
      )}
    </div>
  );
}
