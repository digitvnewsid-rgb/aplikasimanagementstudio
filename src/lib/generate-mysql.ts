import type { DB } from "../store";

/**
 * Generate MySQL schema + seed data (phpMyAdmin compatible)
 */
export function generateMySQLSchema(db: DB): string {
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

  const sql: string[] = [];

  sql.push(`-- ============================================`);
  sql.push(`-- DIGI Studio - MySQL Schema (phpMyAdmin)`);
  sql.push(`-- Generated: ${now}`);
  sql.push(`-- ============================================\n`);

  sql.push(`SET FOREIGN_KEY_CHECKS=0;\n`);

  // ============================================
  // DROP TABLES (opsional)
  // ============================================
  sql.push(`-- Drop tables if exist`);
  sql.push(`DROP TABLE IF EXISTS checkout_lines;`);
  sql.push(`DROP TABLE IF EXISTS checkouts;`);
  sql.push(`DROP TABLE IF EXISTS cash_transactions;`);
  sql.push(`DROP TABLE IF EXISTS invoice_lines;`);
  sql.push(`DROP TABLE IF EXISTS invoices;`);
  sql.push(`DROP TABLE IF EXISTS project_expenses;`);
  sql.push(`DROP TABLE IF EXISTS project_assignments;`);
  sql.push(`DROP TABLE IF EXISTS projects;`);
  sql.push(`DROP TABLE IF EXISTS inventory;`);
  sql.push(`DROP TABLE IF EXISTS employees;`);
  sql.push(`DROP TABLE IF EXISTS clients;`);
  sql.push(`DROP TABLE IF EXISTS users;\n`);

  // ============================================
  // CREATE TABLES
  // ============================================
  sql.push(`-- USERS`);
  sql.push(`CREATE TABLE users (
  id VARCHAR(50) PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  role ENUM('super_admin','admin','project_manager','finance','inventory_staff') NOT NULL,
  avatar VARCHAR(255),
  phone VARCHAR(50),
  active TINYINT(1) DEFAULT 1,
  last_login DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);`);

  sql.push(`-- CLIENTS`);
  sql.push(`CREATE TABLE clients (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  contact VARCHAR(255),
  email VARCHAR(255),
  phone VARCHAR(50),
  address TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);`);

  sql.push(`-- EMPLOYEES`);
  sql.push(`CREATE TABLE employees (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  type ENUM('freelance','monthly') NOT NULL,
  position VARCHAR(255),
  rate DECIMAL(15,2) NOT NULL,
  rate_unit VARCHAR(20) NOT NULL,
  phone VARCHAR(50),
  active TINYINT(1) DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);`);

  sql.push(`-- PROJECTS`);
  sql.push(`CREATE TABLE projects (
  id VARCHAR(50) PRIMARY KEY,
  code VARCHAR(50) NOT NULL,
  name VARCHAR(255) NOT NULL,
  client_id VARCHAR(50),
  value DECIMAL(15,2) NOT NULL,
  estimated_cost DECIMAL(15,2),
  status ENUM('draft','berjalan','selesai','batal') DEFAULT 'draft',
  start_date DATE,
  end_date DATE,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (client_id) REFERENCES clients(id)
);`);

  sql.push(`-- PROJECT ASSIGNMENTS`);
  sql.push(`CREATE TABLE project_assignments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id VARCHAR(50),
  employee_id VARCHAR(50),
  qty INT DEFAULT 1,
  notes TEXT,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (employee_id) REFERENCES employees(id)
);`);

  sql.push(`-- PROJECT EXPENSES`);
  sql.push(`CREATE TABLE project_expenses (
  id VARCHAR(50) PRIMARY KEY,
  project_id VARCHAR(50),
  category ENUM('transport','makan','cemilan','bahan','sewa_alat','editor','kreatif','musik','lisensi','tool','komunikasi','lain'),
  description TEXT,
  amount DECIMAL(15,2) NOT NULL,
  date DATE,
  employee_id VARCHAR(50),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);`);

  sql.push(`-- INVOICES`);
  sql.push(`CREATE TABLE invoices (
  id VARCHAR(50) PRIMARY KEY,
  number VARCHAR(100) NOT NULL,
  project_id VARCHAR(50),
  amount DECIMAL(15,2) NOT NULL,
  paid DECIMAL(15,2) DEFAULT 0,
  issue_date DATE,
  due_date DATE,
  status ENUM('belum_dibayar','sebagian','lunas','jatuh_tempo') DEFAULT 'belum_dibayar',
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id)
);`);

  sql.push(`-- INVOICE LINES`);
  sql.push(`CREATE TABLE invoice_lines (
  id VARCHAR(50) PRIMARY KEY,
  invoice_id VARCHAR(50),
  item TEXT NOT NULL,
  qty INT DEFAULT 1,
  unit VARCHAR(20),
  duration INT DEFAULT 1,
  price DECIMAL(15,2) NOT NULL,
  ppn TINYINT(1) DEFAULT 0,
  discount DECIMAL(5,2) DEFAULT 0,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
);`);

  sql.push(`-- CASH TRANSACTIONS`);
  sql.push(`CREATE TABLE cash_transactions (
  id VARCHAR(50) PRIMARY KEY,
  date DATE NOT NULL,
  type ENUM('masuk','keluar') NOT NULL,
  category ENUM('pembayaran_invoice','biaya_proyek','biaya_non_proyek','gaji_bulanan','gaji_freelance','modal','lain_lain'),
  amount DECIMAL(15,2) NOT NULL,
  description TEXT,
  project_id VARCHAR(50),
  invoice_id VARCHAR(50),
  employee_id VARCHAR(50),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id),
  FOREIGN KEY (invoice_id) REFERENCES invoices(id)
);`);

  sql.push(`-- INVENTORY`);
  sql.push(`CREATE TABLE inventory (
  id VARCHAR(50) PRIMARY KEY,
  code VARCHAR(50) NOT NULL,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100),
  qty INT DEFAULT 1,
  available INT DEFAULT 1,
  unit_value DECIMAL(15,2),
  \`condition\` ENUM('baik','rusak_ringan','rusak_berat','hilang') DEFAULT 'baik',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);`);

  sql.push(`-- CHECKOUTS`);
  sql.push(`CREATE TABLE checkouts (
  id VARCHAR(50) PRIMARY KEY,
  number VARCHAR(100) NOT NULL,
  project_id VARCHAR(50),
  pic_employee_id VARCHAR(50),
  checkout_date DATE,
  expected_return_date DATE,
  actual_return_date DATE,
  status ENUM('dipinjam','selesai','sebagian_dikembalikan','telat') DEFAULT 'dipinjam',
  notes TEXT,
  FOREIGN KEY (project_id) REFERENCES projects(id),
  FOREIGN KEY (pic_employee_id) REFERENCES employees(id)
);`);

  sql.push(`-- CHECKOUT LINES`);
  sql.push(`CREATE TABLE checkout_lines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  checkout_id VARCHAR(50),
  item_id VARCHAR(50),
  qty INT DEFAULT 1,
  returned_qty INT DEFAULT 0,
  damaged_qty INT DEFAULT 0,
  lost_qty INT DEFAULT 0,
  FOREIGN KEY (checkout_id) REFERENCES checkouts(id) ON DELETE CASCADE,
  FOREIGN KEY (item_id) REFERENCES inventory(id)
);`);

  // ============================================
  // INSERT DATA
  // ============================================
  sql.push(`\n-- SEED DATA`);

  // Users
  db.users.forEach(u => {
    sql.push(`INSERT INTO users (id, email, password, name, role, active, created_at) 
VALUES ('${u.id}', '${u.email}', '${u.password}', '${u.name}', '${u.role}', ${u.active ? 1 : 0}, '${u.createdAt}');`);
  });

  // Clients
  db.clients.forEach(c => {
    sql.push(`INSERT INTO clients (id, name, contact, email, phone, address, created_at) 
VALUES ('${c.id}', '${c.name}', '${c.contact}', '${c.email}', '${c.phone}', '${c.address}', '${c.createdAt}');`);
  });

  // Employees
  db.employees.forEach(e => {
    sql.push(`INSERT INTO employees (id, name, type, position, rate, rate_unit, phone, active) 
VALUES ('${e.id}', '${e.name}', '${e.type}', '${e.position}', ${e.rate}, '${e.rateUnit}', '${e.phone}', ${e.active ? 1 : 0});`);
  });

  // Projects
  db.projects.forEach(p => {
    sql.push(`INSERT INTO projects (id, code, name, client_id, value, estimated_cost, status, start_date, end_date, description, created_at)
VALUES ('${p.id}', '${p.code}', '${p.name}', '${p.clientId}', ${p.value}, ${p.estimatedCost}, '${p.status}', '${p.startDate}', '${p.endDate}', '${p.description || ""}', '${p.createdAt}');`);

    p.assignments.forEach(a => {
      sql.push(`INSERT INTO project_assignments (project_id, employee_id, qty, notes) 
VALUES ('${p.id}', '${a.employeeId}', ${a.qty}, '${a.notes || ""}');`);
    });

    (p.expenses || []).forEach(ex => {
      sql.push(`INSERT INTO project_expenses (id, project_id, category, description, amount, date, employee_id) 
VALUES ('${ex.id}', '${p.id}', '${ex.category}', '${ex.description}', ${ex.amount}, '${ex.date}', '${ex.employeeId || ""}');`);
    });
  });

  // Invoices + Lines
  db.invoices.forEach(inv => {
    sql.push(`INSERT INTO invoices (id, number, project_id, amount, paid, issue_date, due_date, status, notes)
VALUES ('${inv.id}', '${inv.number}', '${inv.projectId}', ${inv.amount}, ${inv.paid}, '${inv.issueDate}', '${inv.dueDate}', '${inv.status}', '${inv.notes || ""}');`);

    inv.lines.forEach(line => {
      sql.push(`INSERT INTO invoice_lines (id, invoice_id, item, qty, unit, duration, price, ppn, discount)
VALUES ('${line.id}', '${inv.id}', '${line.item}', ${line.qty}, '${line.unit}', ${line.duration}, ${line.price}, ${line.ppn ? 1 : 0}, ${line.discount});`);
    });
  });

  // Cash
  db.cash.forEach(tx => {
    sql.push(`INSERT INTO cash_transactions (id, date, type, category, amount, description, project_id, invoice_id, employee_id)
VALUES ('${tx.id}', '${tx.date}', '${tx.type}', '${tx.category}', ${tx.amount}, '${tx.description}', '${tx.projectId || ""}', '${tx.invoiceId || ""}', '${tx.employeeId || ""}');`);
  });

  // Inventory
  db.inventory.forEach(item => {
    sql.push(`INSERT INTO inventory (id, code, name, category, qty, available, unit_value, \`condition\`)
VALUES ('${item.id}', '${item.code}', '${item.name}', '${item.category}', ${item.qty}, ${item.available}, ${item.unitValue}, '${item.condition}');`);
  });

  // Checkouts
  db.checkouts.forEach(co => {
    sql.push(`INSERT INTO checkouts (id, number, project_id, pic_employee_id, checkout_date, expected_return_date, actual_return_date, status, notes)
VALUES ('${co.id}', '${co.number}', '${co.projectId}', '${co.picEmployeeId}', '${co.checkoutDate}', '${co.expectedReturnDate}', '${co.actualReturnDate || ""}', '${co.status}', '${co.notes || ""}');`);

    co.lines.forEach(l => {
      sql.push(`INSERT INTO checkout_lines (checkout_id, item_id, qty, returned_qty, damaged_qty, lost_qty)
VALUES ('${co.id}', '${l.itemId}', ${l.qty}, ${l.returnedQty}, ${l.damagedQty}, ${l.lostQty});`);
    });
  });

  sql.push(`\nSET FOREIGN_KEY_CHECKS=1;`);
  sql.push(`-- End of MySQL Schema`);

  return sql.join("\n");
}
