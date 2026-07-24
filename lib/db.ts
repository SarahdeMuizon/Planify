import { createClient, type Client } from '@libsql/client';

declare global {
  var __dbClient: Client | undefined;
  var __dbInitialized: boolean | undefined;
}

export function getClient(): Client {
  if (!global.__dbClient) {
    global.__dbClient = createClient({
      url: process.env.LIBSQL_URL || 'file:local.db',
      authToken: process.env.LIBSQL_AUTH_TOKEN,
    });
  }
  return global.__dbClient;
}

export async function getDb(): Promise<Client> {
  const db = getClient();
  if (!global.__dbInitialized) {
    await initSchema(db);
    global.__dbInitialized = true;
  }
  return db;
}

export type HotelStatus = 'pending' | 'approved' | 'rejected';

export async function getHotelStatus(hotelId: number): Promise<HotelStatus | null> {
  const db = await getDb();
  const res = await db.execute({ sql: 'SELECT status FROM hotels WHERE id = ?', args: [hotelId] });
  if (res.rows.length === 0) return null;
  return res.rows[0].status as HotelStatus;
}

// Vérifie qu'un employé appartient bien à l'hôtel du manager connecté,
// pour éviter tout accès croisé entre hôtels via un employeeId deviné.
export async function employeeBelongsToHotel(employeeId: number, hotelId: number): Promise<boolean> {
  const db = await getDb();
  const res = await db.execute({
    sql: 'SELECT id FROM employees WHERE id = ? AND hotel_id = ?',
    args: [employeeId, hotelId],
  });
  return res.rows.length > 0;
}

async function initSchema(db: Client) {
  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS hotels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS managers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hotel_id INTEGER NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'owner',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT '#AEC6CF',
      department TEXT NOT NULL DEFAULT 'Gestion Clientèle',
      access_token TEXT NOT NULL UNIQUE,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS schedule_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
      day_of_week INTEGER NOT NULL CHECK(day_of_week >= 0 AND day_of_week <= 6),
      start_time TEXT,
      end_time TEXT,
      start_time2 TEXT,
      end_time2 TEXT,
      UNIQUE(employee_id, day_of_week)
    );

    CREATE TABLE IF NOT EXISTS schedule_exceptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      start_time TEXT,
      end_time TEXT,
      start_time2 TEXT,
      end_time2 TEXT,
      note TEXT,
      UNIQUE(employee_id, date)
    );

    CREATE TABLE IF NOT EXISTS paid_leaves (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      leave_type TEXT NOT NULL DEFAULT 'cp',
      note TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS leave_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
      leave_type TEXT NOT NULL DEFAULT 'cp',
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      comment TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      rejection_reason TEXT,
      reviewed_at TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS timeclock (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      clocked_at TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      employee_name TEXT NOT NULL,
      message TEXT NOT NULL,
      read_at TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reception_planning (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      week_start TEXT NOT NULL,
      zone TEXT NOT NULL DEFAULT 'reception',
      day_of_week INTEGER NOT NULL DEFAULT 0,
      slot TEXT NOT NULL,
      employee_id INTEGER REFERENCES employees(id) ON DELETE CASCADE,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(week_start, zone, day_of_week, slot, employee_id)
    );

    CREATE TABLE IF NOT EXISTS reception_closed (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      week_start TEXT NOT NULL,
      zone TEXT NOT NULL DEFAULT 'reception',
      day_of_week INTEGER NOT NULL DEFAULT 0,
      slot TEXT NOT NULL,
      UNIQUE(week_start, zone, day_of_week, slot)
    );
  `);

  // Migrations — colonnes ajoutées progressivement
  const migrations = [
    "ALTER TABLE employees ADD COLUMN department TEXT NOT NULL DEFAULT 'Gestion Clientèle'",
    'ALTER TABLE schedule_templates ADD COLUMN start_time2 TEXT',
    'ALTER TABLE schedule_templates ADD COLUMN end_time2 TEXT',
    'ALTER TABLE schedule_exceptions ADD COLUMN start_time2 TEXT',
    'ALTER TABLE schedule_exceptions ADD COLUMN end_time2 TEXT',
    "ALTER TABLE paid_leaves ADD COLUMN leave_type TEXT NOT NULL DEFAULT 'cp'",
    "ALTER TABLE employees ADD COLUMN role TEXT NOT NULL DEFAULT 'employee'",
    "ALTER TABLE employees ADD COLUMN contract_start TEXT",
    "ALTER TABLE employees ADD COLUMN contract_end TEXT",
    "ALTER TABLE leave_requests ADD COLUMN certificate_data TEXT",
    "ALTER TABLE leave_requests ADD COLUMN certificate_name TEXT",
    "ALTER TABLE reception_planning ADD COLUMN day_of_week INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE reception_planning ADD COLUMN zone TEXT NOT NULL DEFAULT 'reception'",
    "ALTER TABLE reception_closed ADD COLUMN zone TEXT NOT NULL DEFAULT 'reception'",
    // Multi-tenant : identifiant d'hôtel sur chaque table qui n'est pas déjà
    // rattachée à un hôtel via employee_id (employees, notifications, reception_*)
    "ALTER TABLE employees ADD COLUMN hotel_id INTEGER REFERENCES hotels(id)",
    "ALTER TABLE notifications ADD COLUMN hotel_id INTEGER REFERENCES hotels(id)",
    "ALTER TABLE reception_planning ADD COLUMN hotel_id INTEGER REFERENCES hotels(id)",
    "ALTER TABLE reception_closed ADD COLUMN hotel_id INTEGER REFERENCES hotels(id)",
    // Validation des nouveaux hôtels par la super-admin (Valérie) : les hôtels déjà
    // présents avant cette migration sont considérés approuvés (défaut 'approved' sur
    // l'ALTER), seules les nouvelles inscriptions via /manager/signup partent en 'pending'.
    "ALTER TABLE hotels ADD COLUMN status TEXT NOT NULL DEFAULT 'approved'",
  ];
  for (const sql of migrations) {
    try { await db.execute(sql); } catch { /* déjà présent */ }
  }

  await migrateReceptionPlanningConstraint(db);
  await migrateReceptionZones(db);
  await ensureDefaultHotel(db);
}

// Rattache toutes les données pré-existantes (créées avant la migration multi-tenant)
// à un hôtel "par défaut", pour que rien ne soit perdu ni orphelin.
async function ensureDefaultHotel(db: Client) {
  try {
    const orphanEmployees = await db.execute(
      'SELECT COUNT(*) as c FROM employees WHERE hotel_id IS NULL'
    );
    const orphanCount = Number(orphanEmployees.rows[0]?.c || 0);
    if (orphanCount === 0) return;

    let hotelId: number;
    const existing = await db.execute('SELECT id FROM hotels ORDER BY id ASC LIMIT 1');
    if (existing.rows.length > 0) {
      hotelId = Number(existing.rows[0].id);
    } else {
      const created = await db.execute({
        sql: "INSERT INTO hotels (name) VALUES ('Mon Hôtel') RETURNING id",
        args: [],
      });
      hotelId = Number(created.rows[0].id);
    }

    await db.execute({ sql: 'UPDATE employees SET hotel_id = ? WHERE hotel_id IS NULL', args: [hotelId] });
    await db.execute({ sql: 'UPDATE notifications SET hotel_id = ? WHERE hotel_id IS NULL', args: [hotelId] });
    await db.execute({ sql: 'UPDATE reception_planning SET hotel_id = ? WHERE hotel_id IS NULL', args: [hotelId] });
    await db.execute({ sql: 'UPDATE reception_closed SET hotel_id = ? WHERE hotel_id IS NULL', args: [hotelId] });
  } catch (e) {
    console.error('ensureDefaultHotel error:', e);
  }
}

async function migrateReceptionZones(db: Client) {
  // reception_planning — add zone to UNIQUE if not already present
  try {
    const res = await db.execute(`SELECT sql FROM sqlite_master WHERE type='table' AND name='reception_planning'`);
    if (res.rows.length) {
      const sql = String(res.rows[0].sql || '').replace(/\s/g, '');
      if (!sql.includes('UNIQUE(week_start,zone')) {
        await db.execute(`CREATE TABLE IF NOT EXISTS reception_planning_z (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          week_start TEXT NOT NULL,
          zone TEXT NOT NULL DEFAULT 'reception',
          day_of_week INTEGER NOT NULL DEFAULT 0,
          slot TEXT NOT NULL,
          employee_id INTEGER REFERENCES employees(id) ON DELETE CASCADE,
          created_at TEXT DEFAULT (datetime('now')),
          hotel_id INTEGER REFERENCES hotels(id),
          UNIQUE(week_start, zone, day_of_week, slot, employee_id)
        )`);
        await db.execute(
          `INSERT OR IGNORE INTO reception_planning_z (id, week_start, zone, day_of_week, slot, employee_id, created_at, hotel_id)
           SELECT id, week_start, COALESCE(zone, 'reception'), day_of_week, slot, employee_id, created_at, hotel_id FROM reception_planning`
        );
        await db.execute('DROP TABLE reception_planning');
        await db.execute('ALTER TABLE reception_planning_z RENAME TO reception_planning');
      }
    }
  } catch (e) { console.error('reception_planning zone migration:', e); }

  // reception_closed — add zone to UNIQUE if not already present
  try {
    const res = await db.execute(`SELECT sql FROM sqlite_master WHERE type='table' AND name='reception_closed'`);
    if (res.rows.length) {
      const sql = String(res.rows[0].sql || '').replace(/\s/g, '');
      if (!sql.includes('UNIQUE(week_start,zone')) {
        await db.execute(`CREATE TABLE IF NOT EXISTS reception_closed_z (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          week_start TEXT NOT NULL,
          zone TEXT NOT NULL DEFAULT 'reception',
          day_of_week INTEGER NOT NULL DEFAULT 0,
          slot TEXT NOT NULL,
          hotel_id INTEGER REFERENCES hotels(id),
          UNIQUE(week_start, zone, day_of_week, slot)
        )`);
        await db.execute(
          `INSERT OR IGNORE INTO reception_closed_z (id, week_start, zone, day_of_week, slot, hotel_id)
           SELECT id, week_start, COALESCE(zone, 'reception'), day_of_week, slot, hotel_id FROM reception_closed`
        );
        await db.execute('DROP TABLE reception_closed');
        await db.execute('ALTER TABLE reception_closed_z RENAME TO reception_closed');
      }
    }
  } catch (e) { console.error('reception_closed zone migration:', e); }
}

async function migrateReceptionPlanningConstraint(db: Client) {
  try {
    const res = await db.execute(
      `SELECT sql FROM sqlite_master WHERE type='table' AND name='reception_planning'`
    );
    if (!res.rows.length) return;
    const normalizedSql = String(res.rows[0].sql || '').replace(/\s/g, '');
    // Skip if already has day_of_week or zone in UNIQUE (both are valid upgraded states)
    if (normalizedSql.includes('UNIQUE(week_start,day_of_week') || normalizedSql.includes('UNIQUE(week_start,zone')) return;

    await db.execute(`CREATE TABLE IF NOT EXISTS reception_planning_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      week_start TEXT NOT NULL,
      day_of_week INTEGER NOT NULL DEFAULT 0,
      slot TEXT NOT NULL,
      employee_id INTEGER REFERENCES employees(id) ON DELETE CASCADE,
      created_at TEXT DEFAULT (datetime('now')),
      hotel_id INTEGER REFERENCES hotels(id),
      UNIQUE(week_start, day_of_week, slot, employee_id)
    )`);
    await db.execute(
      `INSERT OR IGNORE INTO reception_planning_new (id, week_start, day_of_week, slot, employee_id, created_at, hotel_id)
       SELECT id, week_start, COALESCE(day_of_week, 0), slot, employee_id, created_at, hotel_id FROM reception_planning`
    );
    await db.execute('DROP TABLE reception_planning');
    await db.execute('ALTER TABLE reception_planning_new RENAME TO reception_planning');
  } catch (e) {
    console.error('reception_planning migration error:', e);
  }
}
