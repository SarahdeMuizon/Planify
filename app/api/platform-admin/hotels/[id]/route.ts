import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getPlatformAdminSession } from '@/lib/auth';

// PATCH /api/platform-admin/hotels/[id]  { status: 'approved' | 'rejected' | 'pending' }
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authed = await getPlatformAdminSession();
  if (!authed) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

  const { id } = await params;
  const { status } = await req.json();
  if (!['approved', 'rejected', 'pending'].includes(status)) {
    return NextResponse.json({ error: 'Statut invalide' }, { status: 400 });
  }

  const db = await getDb();
  const result = await db.execute({
    sql: 'UPDATE hotels SET status = ? WHERE id = ? RETURNING *',
    args: [status, Number(id)],
  });
  if (result.rows.length === 0) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });

  return NextResponse.json(result.rows[0]);
}
