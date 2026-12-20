import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  isAdminConfigured,
  verifyAdminCredentials,
} from '@/lib/admin-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { error: '관리자 비밀번호(ADMIN_PASSWORD) 환경변수가 설정되지 않았습니다.' },
      { status: 503 }
    );
  }

  let username = '';
  let password = '';
  try {
    const body = (await request.json()) as { username?: string; password?: string };
    username = typeof body.username === 'string' ? body.username : '';
    password = typeof body.password === 'string' ? body.password : '';
  } catch {
    return NextResponse.json({ error: '요청 형식이 올바르지 않습니다.' }, { status: 400 });
  }

  if (!verifyAdminCredentials(username, password)) {
    return NextResponse.json(
      { error: '아이디 또는 비밀번호가 일치하지 않습니다.' },
      { status: 401 }
    );
  }

  const token = createSessionToken(username.trim());
  const isHttps =
    request.headers.get('x-forwarded-proto') === 'https' ||
    request.url.startsWith('https://') ||
    process.env.VERCEL_ENV === 'production';

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });
  return response;
}
