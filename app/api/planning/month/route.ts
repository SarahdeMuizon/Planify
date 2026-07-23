import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getManagerSession } from '@/lib/auth';
import { getAllEmployeesMonthSchedule } from '@/lib/schedule';
import type { Employee } from '@/types';

async function resolveHotelId(req: NextRequest): Promise<number | null> {
  const session = await getManagerSession();
  if (session) return session.hotelId;
  const { searchParams } = new URL(req.url);
  const empToken = searchParams.get('employeeToken');
  if (!empToken) return null;
  const db = await getDb();
  const r = await db.execute({ sql: 'SELECT hotel_id FROM employees WHERE access_token = ?', args: [empToken] });
  return r.rows.length > 0 ? Number(r.rows[0].hotel_id) : null;
}

export async function GET(req: NextRequest) {
  const hotelId = await resolveHotelId(req);
  if (hotelId === null) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const now = new Date();
  const year = Number(searchParams.get('year') || now.getFullYear());
  const month = Number(searchParams.get('month') || now.getMonth() + 1);

  const { startOfMonth, endOfMonth, format } = await import('date-fns');
  const ms = startOfMonth(new Date(year, month - 1));
  const me = endOfMonth(ms);
  const mStart = format(ms, 'yyyy-MM-dd');
  const mEnd   = format(me, 'yyyy-MM-dd');

  const db = await getDb();
  const employeesRes = await db.execute({
    sql: `SELECT * FROM employees WHERE hotel_id = ? AND (contract_start IS NULL OR contract_start <= ?) AND (contract_end IS NULL OR contract_end >= ?) ORDER BY name ASC`,
    args: [hotelId, mEnd, mStart],
  });
  const employees = employeesRes.rows as unknown as Employee[];

  const data = await getAllEmployeesMonthSchedule(year, month, employees);
  return NextResponse.json(data);
}
