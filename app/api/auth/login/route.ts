import { NextRequest, NextResponse } from 'next/server';
import { verifyManagerCredentials, createManagerToken } from '@/lib/auth';
import { getHotelStatus } from '@/lib/db';

export async function POST(req: NextRequest) {
  const { email, password } = await req.json();
  if (!email || !password) {
    return NextResponse.json({ error: 'Email et mot de passe requis' }, { status: 400 });
  }

  const manager = await verifyManagerCredentials(email, password);
  if (!manager) {
    return NextResponse.json({ error: 'Identifiants incorrects' }, { status: 401 });
  }

  const status = await getHotelStatus(manager.hotel_id);
  if (status === 'pending') {
    return NextResponse.json(
      { error: 'Votre demande est en attente de validation. Vous recevrez un email dès que votre accès sera approuvé.' },
      { status: 403 }
    );
  }
  if (status === 'rejected') {
    return NextResponse.json(
      { error: "Cette demande d'accès n'a pas été approuvée. Contactez-nous pour plus d'informations." },
      { status: 403 }
    );
  }

  const token = await createManagerToken({
    managerId: manager.id,
    hotelId: manager.hotel_id,
    role: manager.role,
  });
  const res = NextResponse.json({ ok: true, role: manager.role });
  res.cookies.set('manager_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  });
  return res;
}
