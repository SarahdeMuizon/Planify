import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { getDb } from './db';

export type ManagerRole = 'owner' | 'manager' | 'admin';

const getSecret = () =>
  new TextEncoder().encode(
    process.env.JWT_SECRET || 'fallback-dev-secret-do-not-use-in-prod'
  );

export interface ManagerSession {
  managerId: number;
  hotelId: number;
  role: ManagerRole;
  employeeToken?: string;
}

export interface CreateTokenParams {
  managerId: number;
  hotelId: number;
  role?: ManagerRole;
  employeeToken?: string;
}

export async function createManagerToken(params: CreateTokenParams): Promise<string> {
  const { managerId, hotelId, role = 'manager', employeeToken } = params;
  const payload: Record<string, string | number> = { managerId, hotelId, role };
  if (employeeToken) payload.employeeToken = employeeToken;
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecret());
}

export async function getManagerSession(): Promise<ManagerSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('manager_token')?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (typeof payload.hotelId !== 'number' || typeof payload.managerId !== 'number') return null;
    const role = payload.role as ManagerRole;
    if (role !== 'owner' && role !== 'manager' && role !== 'admin') return null;
    return {
      managerId: payload.managerId,
      hotelId: payload.hotelId,
      role,
      ...(payload.employeeToken ? { employeeToken: payload.employeeToken as string } : {}),
    };
  } catch {
    return null;
  }
}

export interface ManagerRow {
  id: number;
  hotel_id: number;
  name: string;
  email: string;
  role: ManagerRole;
}

// Vérifie l'email + mot de passe d'un manager contre la table `managers`.
export async function verifyManagerCredentials(email: string, password: string): Promise<ManagerRow | null> {
  const db = await getDb();
  const res = await db.execute({
    sql: 'SELECT id, hotel_id, name, email, password_hash, role FROM managers WHERE email = ?',
    args: [email.trim().toLowerCase()],
  });
  if (res.rows.length === 0) return null;
  const row = res.rows[0];
  const ok = await bcrypt.compare(password, String(row.password_hash));
  if (!ok) return null;
  return {
    id: Number(row.id),
    hotel_id: Number(row.hotel_id),
    name: String(row.name),
    email: String(row.email),
    role: row.role as ManagerRole,
  };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}
