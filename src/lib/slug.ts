import { createHash } from 'node:crypto';

export function slugify(input: string, maxLength = 72): string {
  const base = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');

  if (!base) return 'item';
  if (base.length <= maxLength) return base;
  const sliced = base.slice(0, maxLength);
  const lastDash = sliced.lastIndexOf('-');
  return (lastDash > 24 ? sliced.slice(0, lastDash) : sliced).replace(/-+$/g, '');
}

export function sha256(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

export function stripMarkup(raw: string): string {
  if (!raw) return '';
  let text = raw
    // Convert common Steam BBCode / HTML breaks into newlines first
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|li|h[1-6]|tr)\s*>/gi, '\n')
    .replace(/\[\*\s*\]/g, '\n- ')
    .replace(/\[\/?\s*(?:h[1-6]|b|i|u|strike|spoiler|quote|code|list|olist|table|tr|th|td|noparse|img|previewyoutube|dynamiclink|carousel)[^\]]*\]/gi, ' ')
    .replace(/\[url=([^\]]+)\](.*?)\[\/url\]/gi, '$2')
    .replace(/\[\/?url\]/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) && code > 0 && code < 65536 ? String.fromCharCode(code) : ' ';
    });

  // Remove raw Steam clan image placeholders
  text = text.replace(/\{STEAM_CLAN_IMAGE\}[^\s)]*/g, '');
  text = text.replace(/https?:\/\/[^\s]+(?:jpg|jpeg|png|webp|gif)/gi, '');

  // Clean whitespace line by line
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/[ \t\f\v]+/g, ' ').trim())
    .filter((line) => line.length > 0);

  return lines.join('\n').trim();
}

export function extractExcerpt(raw: string, maxChars = 600): string {
  const clean = stripMarkup(raw).replace(/\n+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  const sliced = clean.slice(0, maxChars);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > maxChars * 0.6 ? sliced.slice(0, lastSpace) : sliced).trim()}...`;
}

export function safeJsonParse<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function formatUtcDate(iso: string | null | undefined): string {
  if (!iso) return 'N/A';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatUtcDateTime(iso: string | null | undefined): string {
  if (!iso) return 'N/A';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }).format(date)} UTC`;
}

export function formatNumber(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-US').format(Math.round(value));
}

export function formatPrice(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—';
  if (value === 0) return 'Free';
  return `$${value.toFixed(2)}`;
}

export function getSiteUrl(): string {
  const configured = process.env.SITE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  if (process.env.VERCEL_ENV === 'production') return 'https://fatetide.fun';
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL.replace(/\/+$/, '')}`;
  return 'http://localhost:3000';
}
