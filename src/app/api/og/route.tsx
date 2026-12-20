import fs from 'node:fs';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const runtime = 'nodejs';

const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const ALLOWED_MIME_RE = /^image\/(jpeg|jpg|png|webp)$/i;

function isPrivateOrLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (lower === 'localhost' || lower === '::1' || lower.endsWith('.local')) return true;
  if (/^127\./.test(lower)) return true;
  if (/^10\./.test(lower)) return true;
  if (/^192\.168\./.test(lower)) return true;
  if (/^169\.254\./.test(lower)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(lower)) return true;
  return false;
}

function mimeFromExt(filePath: string): string | null {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  return null;
}

async function loadImageAsDataUri(imageParam: string | null): Promise<string | null> {
  if (!imageParam) return null;
  const trimmed = imageParam.trim();
  if (!trimmed) return null;

  // 1. Local public image (/images/...) with strict path traversal guard
  if (trimmed.startsWith('/images/')) {
    try {
      const publicImagesRoot = path.resolve(process.cwd(), 'public', 'images');
      const resolved = path.resolve(process.cwd(), 'public', trimmed.replace(/^\/+/, ''));
      if (!resolved.startsWith(publicImagesRoot + path.sep)) return null;
      if (!fs.existsSync(resolved)) return null;

      const mime = mimeFromExt(resolved);
      if (!mime) return null;
      const stat = fs.statSync(resolved);
      if (stat.size <= 0 || stat.size > MAX_IMAGE_BYTES) return null;

      const buf = fs.readFileSync(resolved);
      return `data:${mime};base64,${buf.toString('base64')}`;
    } catch {
      return null;
    }
  }

  // 2. External HTTPS image URL (SSRF-safe)
  if (trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:') return null;
      if (isPrivateOrLocalHostname(parsed.hostname)) return null;

      const res = await fetch(parsed.toString(), {
        headers: { 'User-Agent': 'DropPulse-OG/1.0' },
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) return null;

      const contentType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (!ALLOWED_MIME_RE.test(contentType)) return null;

      const arrayBuf = await res.arrayBuffer();
      if (arrayBuf.byteLength <= 0 || arrayBuf.byteLength > MAX_IMAGE_BYTES) return null;

      const normalizedMime = contentType === 'image/jpg' ? 'image/jpeg' : contentType;
      return `data:${normalizedMime};base64,${Buffer.from(arrayBuf).toString('base64')}`;
    } catch {
      return null;
    }
  }

  return null;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get('title') || 'Live Gaming Patch Notes & OTT Countdowns').slice(0, 120);
  const badge = (searchParams.get('badge') || 'FATETIDE LIVE').slice(0, 40).toUpperCase();
  const subtitle = (searchParams.get('subtitle') || '').slice(0, 72);
  const imageParam = searchParams.get('image');

  const bgDataUri = await loadImageAsDataUri(imageParam);

  const response = new ImageResponse(
    (
      <div
        style={{
          position: 'relative',
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px 64px',
          backgroundColor: '#07090e',
          ...(bgDataUri
            ? {}
            : {
                backgroundImage:
                  'linear-gradient(135deg, rgba(16,185,129,0.26) 0%, #07090e 52%, rgba(6,182,212,0.22) 100%)',
              }),
          color: '#f8fafc',
          fontFamily: 'sans-serif',
          overflow: 'hidden',
        }}
      >
        {bgDataUri ? (
          <img
            src={bgDataUri}
            width={1200}
            height={630}
            alt=""
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '1200px',
              height: '630px',
              objectFit: 'cover',
            }}
          />
        ) : null}

        {bgDataUri ? (
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '1200px',
              height: '630px',
              display: 'flex',
              backgroundImage:
                'linear-gradient(180deg, rgba(7,9,14,0.42) 0%, rgba(7,9,14,0.68) 48%, rgba(7,9,14,0.95) 100%)',
            }}
          />
        ) : null}

        {/* Top bar: Brand + Badge */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                backgroundImage: 'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#07090e',
                fontSize: '28px',
                fontWeight: 900,
              }}
            >
              F
            </div>
            <div
              style={{
                display: 'flex',
                fontSize: '30px',
                fontWeight: 800,
                letterSpacing: '-0.02em',
                color: '#ffffff',
              }}
            >
              FateTide
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 22px',
              borderRadius: '999px',
              border: '2px solid rgba(16,185,129,0.85)',
              backgroundColor: 'rgba(7,9,14,0.78)',
              color: '#6ee7b7',
              fontSize: '18px',
              fontWeight: 800,
              letterSpacing: '0.08em',
            }}
          >
            {badge}
          </div>
        </div>

        {/* Bottom content area: Subtitle + Title + Meta Strip */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            width: '100%',
          }}
        >
          {subtitle ? (
            <div
              style={{
                display: 'flex',
                fontSize: '24px',
                fontWeight: 700,
                color: '#22d3ee',
                letterSpacing: '0.01em',
              }}
            >
              {subtitle}
            </div>
          ) : null}

          <div
            style={{
              display: 'flex',
              fontSize: title.length > 72 ? '44px' : title.length > 48 ? '50px' : '58px',
              fontWeight: 900,
              lineHeight: 1.12,
              letterSpacing: '-0.025em',
              color: '#ffffff',
              maxWidth: '1072px',
            }}
          >
            {title}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderTop: '1px solid rgba(226,232,240,0.22)',
              paddingTop: '20px',
              marginTop: '6px',
              fontSize: '20px',
              color: '#cbd5e1',
            }}
          >
            <div style={{ display: 'flex' }}>FateTide · fatetide.fun</div>
            <div style={{ display: 'flex', color: '#34d399', fontWeight: 700 }}>
              Original Guides · Countdowns · Deals
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );

  response.headers.set('Cache-Control', 'public, max-age=3600, s-maxage=86400');
  return response;
}
