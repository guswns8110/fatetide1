import { NextRequest, NextResponse } from 'next/server';
import { runAutoPublishCycle, type PipelineScope } from '@/pipeline/run-cycle';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (process.env.VERCEL === '1' || process.env.DB_READONLY === '1') {
    return NextResponse.json(
      {
        error:
          'Production on Vercel runs a read-only SQLite bundle. Publish locally via Antigravity /schedule and git push.',
      },
      { status: 501 }
    );
  }

  const configuredSecret = process.env.ADMIN_SECRET?.trim();
  if (configuredSecret) {
    const provided = request.headers.get('x-admin-secret')?.trim();
    if (provided !== configuredSecret) {
      return NextResponse.json({ error: 'Unauthorized: invalid x-admin-secret header.' }, { status: 401 });
    }
  }

  let limit = 5;
  let only: PipelineScope = 'all';

  try {
    const body = (await request.json()) as { limit?: number; only?: string };
    if (typeof body.limit === 'number' && Number.isFinite(body.limit)) {
      limit = Math.max(1, Math.min(25, Math.floor(body.limit)));
    }
    if (
      body.only === 'all' ||
      body.only === 'steam' ||
      body.only === 'rss' ||
      body.only === 'deals' ||
      body.only === 'shows' ||
      body.only === 'codes'
    ) {
      only = body.only;
    }
  } catch {
    // Allow empty POST body with defaults
  }

  try {
    const summary = await runAutoPublishCycle({
      limit,
      only,
      triggerSource: 'admin-api',
    });
    return NextResponse.json(summary);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Pipeline execution failed' },
      { status: 500 }
    );
  }
}
