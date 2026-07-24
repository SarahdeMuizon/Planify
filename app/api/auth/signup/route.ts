import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { hashPassword } from '@/lib/auth';
import { sendNewHotelSignupNotification } from '@/lib/email';

// POST /api/auth/signup  { hotelName, name, email, password }
// Auto-inscription publique : crée un nouvel hôtel + son premier compte manager (owner),
// mais l'hôtel part avec le statut 'pending'. Aucune session n'est ouverte tant que la
// super-admin (Valérie) n'a pas approuvé la demande depuis /platform-admin.
export async function POST(req: NextRequest) {
  const { hotelName, name, email, password } = await req.json();

  if (!hotelName || !name || !email || !password) {
    return NextResponse.json({ error: 'Tous les champs sont requis' }, { status: 400 });
  }
  if (String(password).length < 6) {
    return NextResponse.json({ error: 'Le mot de passe doit contenir au moins 6 caractères' }, { status: 400 });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const db = await getDb();

  const existing = await db.execute({
    sql: 'SELECT id FROM managers WHERE email = ?',
    args: [normalizedEmail],
  });
  if (existing.rows.length > 0) {
    return NextResponse.json({ error: 'Cet email est déjà utilisé' }, { status: 409 });
  }

  const hotelRes = await db.execute({
    sql: "INSERT INTO hotels (name, status) VALUES (?, 'pending') RETURNING id",
    args: [String(hotelName).trim()],
  });
  const hotelId = Number(hotelRes.rows[0].id);

  const passwordHash = await hashPassword(password);
  await db.execute({
    sql: `INSERT INTO managers (hotel_id, name, email, password_hash, role)
          VALUES (?, ?, ?, ?, 'owner')`,
    args: [hotelId, String(name).trim(), normalizedEmail, passwordHash],
  });

  // Notifie la super-admin par email (best-effort, ne bloque jamais la réponse).
  sendNewHotelSignupNotification({
    hotelName: String(hotelName).trim(),
    managerName: String(name).trim(),
    managerEmail: normalizedEmail,
  }).catch((err) => console.error('[signup] notification email échouée:', err));

  // Pas de cookie de session : la demande doit être approuvée avant tout accès.
  return NextResponse.json({ ok: true, pending: true }, { status: 201 });
}
