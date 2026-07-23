import { NextResponse } from 'next/server';
import { getManagerSession } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function GET() {
  const session = await getManagerSession();
  if (!session) return NextResponse.json({ role: null, employeeToken: null });

  let hotelName: string | null = null;
  try {
    const db = await getDb();
    const res = await db.execute({ sql: 'SELECT name FROM hotels WHERE id = ?', args: [session.hotelId] });
    if (res.rows.length > 0) hotelName = String(res.rows[0].name);
  } catch { /* ignore */ }

  return NextResponse.json({
    role: session.role,
    employeeToken: session.employeeToken ?? null,
    hotelId: session.hotelId,
    hotelName,
    managerId: session.managerId,
  });
}
