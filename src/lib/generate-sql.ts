import type { DB } from "../store";

/**
 * Generate PostgreSQL schema + seed data from current application state.
 * Ready to copy-paste and run in Supabase / Neon / Railway / etc.
 */
export function generatePostgreSQLSchema(db: DB): string {
  const now = new Date().toISOString();

  const sql: string[] = [];

  // ============================================
  // HEADER
  // ============================================
  sql.push(`-- ============================================`);
  sql.push(`-- PT. Digi Kreasi Nusantara | DIGI Studio`);
  sql.push(`-- Sistem Manajemen Operasional - PostgreSQL Schema`);
  sql.push(`-- Generated: ${now}`);
  sql.push(`-- ============================================\n`);

  // ============================================
  // ENUMS
  // ============================================
  sql.push(`-- ENUMS`);
  sql.push(`DO $$ BEGIN
  CREATE TYPE employee_type AS ENUM ('freelance', 'monthly');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;`);

  sql.push(`DO $$ BEGIN
  CREATE TYPE project_status AS ENUM ('draft', 'berjalan', 'selesai', 'batal');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;`);

  sql.push(`DO $$ BEGIN
  CREATE TYPE invoice_status AS ENUM ('belum_dibayar', 'sebagian', 'lunas', 'jatuh_tempo');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;`);

  sql.push(`DO $$ BEGIN
  CREATE TYPE tx_type AS ENUM ('masuk', 'keluar');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;`);

  sql.push(`DO $$ BEGIN
  CREATE TYPE tx_category AS ENUM (
    'pembayaran_invoice', 'biaya_proyek', 'biaya_non_proyek',
    'gaji_bulanan', 'gaji_freelance', 'modal', 'lain_lain'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;`);

  sql.push(`DO $$ BEGIN
  CREATE TYPE expense_category AS ENUM (
    'transport', 'makan', 'cemilan', 'bahan', 'sewa_alat',
    'editor', 'kreatif', 'musik', 'lisensi', 'tool', 'komunikasi', 'lain'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;`);

  sql.push(`DO $$ BEGIN
  CREATE TYPE item_condition AS ENUM ('baik', 'rusak_ringan', 'rusak_berat', 'hilang');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;`);

  sql.push(`DO $$ BEGIN
  CREATE TYPE checkout_status AS ENUM ('dipinjam', 'selesai', 'sebagian_dikembalikan', 'telat');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;`);

  sql.push(`DO $$ BEGIN
  CREATE TYPE role_type AS ENUM ('super_admin', 'admin', 'project_manager', 'finance', 'inventory_staff');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;\n`);

  // ============================================
  // TABLES
  // ============================================
  sql.push(`-- TABLES`);

  // users
  sql.push(`CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  name TEXT NOT NULL,
  role role_type NOT NULL,
  avatar TEXT,
  phone TEXT,
  active BOOLEAN DEFAULT TRUE,
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);`);

  // clients
  sql.push(`CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contact TEXT,
  email TEXT,
  phone TEXT,
  address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);`);

  // employees
  sql.push(`CREATE TABLE IF NOT EXISTS employees (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type employee_type NOT NULL,
  position TEXT,
  rate NUMERIC NOT NULL,
  rate_unit TEXT NOT NULL,
  phone TEXT,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);`);

  // projects
  sql.push(`CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  client_id TEXT REFERENCES clients(id),
  value NUMERIC NOT NULL,
  estimated_cost NUMERIC,
  status project_status DEFAULT 'draft',
  start_date DATE,
  end_date DATE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);`);

  // project_assignments
  sql.push(`CREATE TABLE IF NOT EXISTS project_assignments (
  id SERIAL PRIMARY KEY,
  project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
  employee_id TEXT REFERENCES employees(id),
  qty INTEGER DEFAULT 1,
  notes TEXT
);`);

  // project_expenses
  sql.push(`CREATE TABLE IF NOT EXISTS project_expenses (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
  category expense_category NOT NULL,
  description TEXT,
  amount NUMERIC NOT NULL,
  date DATE,
  employee_id TEXT REFERENCES employees(id)
);`);

  // invoices
  sql.push(`CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  number TEXT NOT NULL,
  project_id TEXT REFERENCES projects(id),
  amount NUMERIC NOT NULL,
  paid NUMERIC DEFAULT 0,
  issue_date DATE,
  due_date DATE,
  status invoice_status DEFAULT 'belum_dibayar',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);`);

  // invoice_lines
  sql.push(`CREATE TABLE IF NOT EXISTS invoice_lines (
  id TEXT PRIMARY KEY,
  invoice_id TEXT REFERENCES invoices(id) ON DELETE CASCADE,
  item TEXT NOT NULL,
  qty INTEGER DEFAULT 1,
  unit TEXT,
  duration INTEGER DEFAULT 1,
  price NUMERIC NOT NULL,
  ppn BOOLEAN DEFAULT FALSE,
  discount NUMERIC DEFAULT 0
);`);

  // cash_transactions
  sql.push(`CREATE TABLE IF NOT EXISTS cash_transactions (
  id TEXT PRIMARY KEY,
  date DATE NOT NULL,
  type tx_type NOT NULL,
  category tx_category NOT NULL,
  amount NUMERIC NOT NULL,
  description TEXT,
  project_id TEXT REFERENCES projects(id),
  invoice_id TEXT REFERENCES invoices(id),
  employee_id TEXT REFERENCES employees(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);`);

  // inventory
  sql.push(`CREATE TABLE IF NOT EXISTS inventory (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT,
  qty INTEGER DEFAULT 1,
  available INTEGER DEFAULT 1,
  unit_value NUMERIC,
  condition item_condition DEFAULT 'baik',
  created_at TIMESTAMPTZ DEFAULT NOW()
);`);

  // checkouts
  sql.push(`CREATE TABLE IF NOT EXISTS checkouts (
  id TEXT PRIMARY KEY,
  number TEXT NOT NULL,
  project_id TEXT REFERENCES projects(id),
  pic_employee_id TEXT REFERENCES employees(id),
  checkout_date DATE,
  expected_return_date DATE,
  actual_return_date DATE,
  status checkout_status DEFAULT 'dipinjam',
  notes TEXT
);`);

  // checkout_lines
  sql.push(`CREATE TABLE IF NOT EXISTS checkout_lines (
  id SERIAL PRIMARY KEY,
  checkout_id TEXT REFERENCES checkouts(id) ON DELETE CASCADE,
  item_id TEXT REFERENCES inventory(id),
  qty INTEGER DEFAULT 1,
  returned_qty INTEGER DEFAULT 0,
  damaged_qty INTEGER DEFAULT 0,
  lost_qty INTEGER DEFAULT 0
);`);

  // ============================================
  // INDEXES
  // ============================================
  sql.push(`\n-- INDEXES`);
  sql.push(`CREATE INDEX IF NOT EXISTS idx_cash_project ON cash_transactions(project_id);`);
  sql.push(`CREATE INDEX IF NOT EXISTS idx_cash_date ON cash_transactions(date);`);
  sql.push(`CREATE INDEX IF NOT EXISTS idx_invoice_project ON invoices(project_id);`);
  sql.push(`CREATE INDEX IF NOT EXISTS idx_project_status ON projects(status);`);

  // ============================================
  // SEED DATA
  // ============================================
  sql.push(`\n-- SEED DATA`);

  // Users
  db.users.forEach(u => {
    sql.push(`INSERT INTO users (id, email, password, name, role, active, created_at) 
VALUES ('${u.id}', '${u.email}', '${u.password}', '${u.name}', '${u.role}', ${u.active}, '${u.createdAt}') 
ON CONFLICT (id) DO NOTHING;`);
  });

  // Clients
  db.clients.forEach(c => {
    sql.push(`INSERT INTO clients (id, name, contact, email, phone, address, created_at) 
VALUES ('${c.id}', '${c.name}', '${c.contact}', '${c.email}', '${c.phone}', '${c.address}', '${c.createdAt}') 
ON CONFLICT (id) DO NOTHING;`);
  });

  // Employees
  db.employees.forEach(e => {
    sql.push(`INSERT INTO employees (id, name, type, position, rate, rate_unit, phone, active) 
VALUES ('${e.id}', '${e.name}', '${e.type}', '${e.position}', ${e.rate}, '${e.rateUnit}', '${e.phone}', ${e.active}) 
ON CONFLICT (id) DO NOTHING;`);
  });

  // Projects + Assignments + Expenses
  db.projects.forEach(p => {
    sql.push(`INSERT INTO projects (id, code, name, client_id, value, estimated_cost, status, start_date, end_date, description, created_at)
VALUES ('${p.id}', '${p.code}', '${p.name}', '${p.clientId}', ${p.value}, ${p.estimatedCost}, '${p.status}', '${p.startDate}', '${p.endDate}', '${p.description || ""}', '${p.createdAt}') 
ON CONFLICT (id) DO NOTHING;`);

    // Assignments
    p.assignments.forEach(a => {
      sql.push(`INSERT INTO project_assignments (project_id, employee_id, qty, notes) 
VALUES ('${p.id}', '${a.employeeId}', ${a.qty}, '${a.notes || ""}') ON CONFLICT DO NOTHING;`);
    });

    // Expenses
    (p.expenses || []).forEach(ex => {
      sql.push(`INSERT INTO project_expenses (id, project_id, category, description, amount, date, employee_id) 
VALUES ('${ex.id}', '${p.id}', '${ex.category}', '${ex.description}', ${ex.amount}, '${ex.date}', '${ex.employeeId || ""}') 
ON CONFLICT (id) DO NOTHING;`);
    });
  });

  // Invoices + Lines
  db.invoices.forEach(inv => {
    sql.push(`INSERT INTO invoices (id, number, project_id, amount, paid, issue_date, due_date, status, notes)
VALUES ('${inv.id}', '${inv.number}', '${inv.projectId}', ${inv.amount}, ${inv.paid}, '${inv.issueDate}', '${inv.dueDate}', '${inv.status}', '${inv.notes || ""}')
ON CONFLICT (id) DO NOTHING;`);

    inv.lines.forEach(line => {
      sql.push(`INSERT INTO invoice_lines (id, invoice_id, item, qty, unit, duration, price, ppn, discount)
VALUES ('${line.id}', '${inv.id}', '${line.item}', ${line.qty}, '${line.unit}', ${line.duration}, ${line.price}, ${line.ppn}, ${line.discount})
ON CONFLICT (id) DO NOTHING;`);
    });
  });

  // Cash
  db.cash.forEach(tx => {
    sql.push(`INSERT INTO cash_transactions (id, date, type, category, amount, description, project_id, invoice_id, employee_id)
VALUES ('${tx.id}', '${tx.date}', '${tx.type}', '${tx.category}', ${tx.amount}, '${tx.description}', '${tx.projectId || ""}', '${tx.invoiceId || ""}', '${tx.employeeId || ""}')
ON CONFLICT (id) DO NOTHING;`);
  });

  // Inventory
  db.inventory.forEach(item => {
    sql.push(`INSERT INTO inventory (id, code, name, category, qty, available, unit_value, condition)
VALUES ('${item.id}', '${item.code}', '${item.name}', '${item.category}', ${item.qty}, ${item.available}, ${item.unitValue}, '${item.condition}')
ON CONFLICT (id) DO NOTHING;`);
  });

  // Checkouts + Lines
  db.checkouts.forEach(co => {
    sql.push(`INSERT INTO checkouts (id, number, project_id, pic_employee_id, checkout_date, expected_return_date, actual_return_date, status, notes)
VALUES ('${co.id}', '${co.number}', '${co.projectId}', '${co.picEmployeeId}', '${co.checkoutDate}', '${co.expectedReturnDate}', '${co.actualReturnDate || ""}', '${co.status}', '${co.notes || ""}')
ON CONFLICT (id) DO NOTHING;`);

    co.lines.forEach(l => {
      sql.push(`INSERT INTO checkout_lines (checkout_id, item_id, qty, returned_qty, damaged_qty, lost_qty)
VALUES ('${co.id}', '${l.itemId}', ${l.qty}, ${l.returnedQty}, ${l.damagedQty}, ${l.lostQty}) ON CONFLICT DO NOTHING;`);
    });
  });

  sql.push(`\n-- End of schema`);

  return sql.join("\n");
}
