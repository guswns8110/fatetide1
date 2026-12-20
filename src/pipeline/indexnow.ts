import { getSiteUrl } from '@/lib/slug';

export async function pingIndexNow(paths: string[]): Promise<{ sent: boolean; message: string }> {
  const key = process.env.INDEXNOW_KEY?.trim();
  const siteUrl = getSiteUrl();

  if (!key) {
    return { sent: false, message: 'INDEXNOW_KEY not set — skipped' };
  }
  if (siteUrl.includes('localhost') || siteUrl.includes('127.0.0.1')) {
    return { sent: false, message: 'localhost SITE_URL — skipped' };
  }
  if (paths.length === 0) {
    return { sent: false, message: 'no new URLs to submit' };
  }

  const host = new URL(siteUrl).host;
  const urlList = paths.map((p) => `${siteUrl}${p.startsWith('/') ? p : `/${p}`}`);

  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host,
        key,
        keyLocation: `${siteUrl}/${key}.txt`,
        urlList,
      }),
    });

    return {
      sent: res.ok,
      message: `IndexNow HTTP ${res.status} (${urlList.length} URLs)`,
    };
  } catch (err) {
    return {
      sent: false,
      message: err instanceof Error ? err.message : String(err),
    };
  }
}
