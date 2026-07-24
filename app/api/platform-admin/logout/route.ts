import { NextResponse } from 'next/server';
import { PLATFORM_ADMIN_COOKIE } from '@/lib/auth';

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(PLATFORM_ADMIN_COOKIE);
  return res;
}
