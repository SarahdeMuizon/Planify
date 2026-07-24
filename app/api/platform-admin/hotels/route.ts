import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getPlatformAdminSession } from '@/lib/auth';

// GET /api/platform-admin/hotels — liste tous les hôtels avec leur(s) manager(s)
export async function GET() {
  const authed = await getPlatformAdminSession();
  if (!authed) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

  const db = await getDb();
  const hotelsRes = await db.execute(
    'SELECT id, name, status, created_at FROM hotels ORDER BY created_at DESC'
  );
  const managersRes = await db.execute(
    "SELECT hotel_id, name, email, role, created_at FROM managers ORDER BY created_at ASC"
  );

  const managersByHotel = new Map<number, unknown[]>();
  for (const m of managersRes.rows) {
    const hid = Number(m.hotel_id);
    if (!managersByHotel.has(hid)) managersByHotel.set(hid, []);
    managersByHotel.get(hid)!.push({ name: m.name, email: m.email, role: m.role, created_at: m.created_at });
  }

  const hotels = hotelsRes.rows.map(h => ({
    id: h.id,
    name: h.name,
    status: h.status,
    created_at: h.created_at,
    managers: managersByHotel.get(Number(h.id)) || [],
  }));

  return NextResponse.json(hotels);
}
