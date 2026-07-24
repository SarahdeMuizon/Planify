import { NextRequest, NextResponse } from 'next/server';
import { checkPlatformAdminPassword, createPlatformAdminToken, PLATFORM_ADMIN_COOKIE } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const { password } = await req.json();
  if (!checkPlatformAdminPassword(password)) {
    return NextResponse.json({ error: 'Mot de passe incorrect' }, { status: 401 });
  }

  const token = await createPlatformAdminToken();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(PLATFORM_ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 30,
    path: '/',
  });
  return res;
}
