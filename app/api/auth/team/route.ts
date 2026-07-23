import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getManagerSession, hashPassword } from '@/lib/auth';

// GET /api/auth/team — liste les comptes manager du même hôtel
export async function GET() {
  const session = await getManagerSession();
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

  const db = await getDb();
  const res = await db.execute({
    sql: 'SELECT id, name, email, role, created_at FROM managers WHERE hotel_id = ? ORDER BY created_at ASC',
    args: [session.hotelId],
  });
  return NextResponse.json(res.rows);
}

// POST /api/auth/team  { name, email, password } — ajoute un compte manager au même hôtel
export async function POST(req: NextRequest) {
  const session = await getManagerSession();
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

  const { name, email, password } = await req.json();
  if (!name || !email || !password) {
    return NextResponse.json({ error: 'Tous les champs sont requis' }, { status: 400 });
  }
  if (String(password).length < 6) {
    return NextResponse.json({ error: 'Le mot de passe doit contenir au moins 6 caractères' }, { status: 400 });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const db = await getDb();

  const existing = await db.execute({ sql: 'SELECT id FROM managers WHERE email = ?', args: [normalizedEmail] });
  if (existing.rows.length > 0) {
    return NextResponse.json({ error: 'Cet email est déjà utilisé' }, { status: 409 });
  }

  const passwordHash = await hashPassword(password);
  const result = await db.execute({
    sql: `INSERT INTO managers (hotel_id, name, email, password_hash, role)
          VALUES (?, ?, ?, ?, 'manager') RETURNING id, name, email, role, created_at`,
    args: [session.hotelId, String(name).trim(), normalizedEmail, passwordHash],
  });
  return NextResponse.json(result.rows[0], { status: 201 });
}

// DELETE /api/auth/team?id=5 — retire un compte manager (pas soi-même, même hôtel uniquement)
export async function DELETE(req: NextRequest) {
  const session = await getManagerSession();
  if (!session) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id manquant' }, { status: 400 });
  if (Number(id) === session.managerId) {
    return NextResponse.json({ error: 'Vous ne pouvez pas vous retirer vous-même' }, { status: 400 });
  }

  const db = await getDb();
  await db.execute({
    sql: 'DELETE FROM managers WHERE id = ? AND hotel_id = ?',
    args: [Number(id), session.hotelId],
  });
  return NextResponse.json({ ok: true });
}
