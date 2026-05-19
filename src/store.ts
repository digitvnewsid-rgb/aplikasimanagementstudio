import { useSyncExternalStore } from "react";
import type {
  CashTx, Checkout, Client, Employee, InventoryItem, Invoice, Project, User,
} from "./types";

const KEY = "opskantor.db.v1";

export interface DB {
  users: User[];
  clients: Client[];
  employees: Employee[];
  projects: Project[];
  invoices: Invoice[];
  cash: CashTx[];
  inventory: InventoryItem[];
  checkouts: Checkout[];
}

const seed = (): DB => ({
  users: [
    { id: "u1", email: "superadmin@ops.id", password: "superadmin", name: "Budi Santoso", role: "super_admin", active: true, phone: "0811-0001", createdAt: "2025-01-01" },
    { id: "u2", email: "admin@ops.id", password: "admin123", name: "Sari Wulandari", role: "admin", active: true, phone: "0811-0002", createdAt: "2025-01-01" },
    { id: "u3", email: "pm@ops.id", password: "pm123", name: "Rian Pratama", role: "project_manager", active: true, phone: "0811-0003", createdAt: "2025-01-15" },
    { id: "u4", email: "finance@ops.id", password: "finance123", name: "Dewi Lestari", role: "finance", active: true, phone: "0811-0004", createdAt: "2025-02-01" },
    { id: "u5", email: "inventory@ops.id", password: "inv123", name: "Agus Hermawan", role: "inventory_staff", active: true, phone: "0811-0005", createdAt: "2025-02-01" },
  ],
  clients: [
    { id: "c1", name: "PT Maju Bersama", contact: "Pak Hadi", email: "hadi@maju.co.id", phone: "021-5550101", address: "Jakarta Selatan", createdAt: "2025-01-12" },
    { id: "c2", name: "CV Sinar Kreatif", contact: "Bu Lina", email: "lina@sinar.id", phone: "0812-3344-5566", address: "Bandung", createdAt: "2025-02-03" },
    { id: "c3", name: "Toko Anugrah", contact: "Pak Doni", email: "doni@anugrah.id", phone: "0857-9988-1122", address: "Surabaya", createdAt: "2025-03-21" },
  ],
  employees: [
    { id: "e1", name: "Andi Wijaya", type: "monthly", position: "Project Manager", rate: 8000000, rateUnit: "per_bulan", phone: "0811-1111", active: true },
    { id: "e2", name: "Citra Dewi", type: "monthly", position: "Akunting", rate: 5500000, rateUnit: "per_bulan", phone: "0811-2222", active: true },
    { id: "e3", name: "Eko Prasetyo", type: "freelance", position: "Videografer", rate: 750000, rateUnit: "per_hari", phone: "0811-3333", active: true },
    { id: "e4", name: "Fajar Nugroho", type: "freelance", position: "Editor", rate: 500000, rateUnit: "per_hari", phone: "0811-4444", active: true },
    { id: "e5", name: "Gita Permata", type: "freelance", position: "Talent / MC", rate: 1500000, rateUnit: "per_proyek", phone: "0811-5555", active: true },
  ],
  projects: [
    {
      id: "p1", code: "PRJ-2025-001", name: "Video Profil PT Maju Bersama", clientId: "c1",
      value: 35000000, estimatedCost: 18000000, status: "berjalan",
      startDate: "2025-09-01", endDate: "2025-10-15",
      description: "Produksi video profil 5 menit + B-roll",
      assignments: [
        { employeeId: "e3", qty: 6, notes: "Shooting 6 hari" },
        { employeeId: "e4", qty: 8, notes: "Editing 8 hari" },
        { employeeId: "e5", qty: 1, notes: "Voice over" },
      ],
      expenses: [
        { id: "ex1", category: "transport", description: "Transportasi tim ke lokasi shooting Jakarta Selatan", amount: 850000, date: "2025-09-02", employeeId: "e3" },
        { id: "ex2", category: "makan", description: "Makan siang tim (6 orang x 2 hari)", amount: 1200000, date: "2025-09-03", employeeId: "e1" },
        { id: "ex3", category: "cemilan", description: "Snack & kopi tim editing", amount: 350000, date: "2025-09-10" },
        { id: "ex4", category: "sewa_alat", description: "Sewa lensa telephoto Canon 70-200mm", amount: 700000, date: "2025-09-02", employeeId: "e3" },
        { id: "ex5", category: "tool", description: "Langganan Adobe Premiere Pro (bulanan)", amount: 650000, date: "2025-09-05" },
        { id: "ex6", category: "editor", description: "Extra editing overtime 3 hari", amount: 1500000, date: "2025-09-15", employeeId: "e4" },
      ],
      createdAt: "2025-08-25",
    },
    {
      id: "p2", code: "PRJ-2025-002", name: "Liputan Event CV Sinar", clientId: "c2",
      value: 12000000, estimatedCost: 6500000, status: "selesai",
      startDate: "2025-08-10", endDate: "2025-08-12",
      description: "Liputan event launching produk",
      assignments: [
        { employeeId: "e3", qty: 2 },
        { employeeId: "e4", qty: 3 },
      ],
      expenses: [
        { id: "ex7", category: "transport", description: "Transportasi Bandung pp (2 tim)", amount: 600000, date: "2025-08-10", employeeId: "e3" },
        { id: "ex8", category: "makan", description: "Makan siang + air mineral event", amount: 450000, date: "2025-08-10" },
        { id: "ex9", category: "cemilan", description: "Snack tim saat perjalanan", amount: 200000, date: "2025-08-10" },
        { id: "ex10", category: "kreatif", description: " musik tema event dari stock music berlisensi", amount: 350000, date: "2025-08-13" },
      ],
      createdAt: "2025-08-01",
    },
  ],
  invoices: [
    {
      id: "i1", number: "INV/2025/09/001", projectId: "p1",
      lines: [
        { id: "il1", item: "Jasa Videografi", qty: 1, unit: "paket", duration: 1, price: 8500000, ppn: true, discount: 0 },
        { id: "il2", item: "Jasa Editing Video", qty: 1, unit: "paket", duration: 1, price: 5000000, ppn: true, discount: 0 },
        { id: "il3", item: "Talent / Voice Over", qty: 1, unit: "unit", duration: 1, price: 1500000, ppn: false, discount: 0 },
        { id: "il4", item: "Sewa Lighting Studio", qty: 2, unit: "hari", duration: 2, price: 500000, ppn: true, discount: 10 },
      ],
      amount: 17500000, paid: 17500000, issueDate: "2025-09-02", dueDate: "2025-09-16", status: "lunas", notes: "DP 50%",
    },
    {
      id: "i2", number: "INV/2025/10/002", projectId: "p1",
      lines: [
        { id: "il5", item: "Jasa Videografi", qty: 1, unit: "paket", duration: 1, price: 8500000, ppn: true, discount: 0 },
        { id: "il6", item: "Jasa Editing Video", qty: 1, unit: "paket", duration: 1, price: 5000000, ppn: true, discount: 0 },
        { id: "il7", item: "Talent / Voice Over", qty: 1, unit: "unit", duration: 1, price: 1500000, ppn: false, discount: 0 },
        { id: "il8", item: "Sewa Lighting Studio", qty: 2, unit: "hari", duration: 2, price: 500000, ppn: true, discount: 10 },
      ],
      amount: 17500000, paid: 0, issueDate: "2025-10-15", dueDate: "2025-10-29", status: "belum_dibayar", notes: "Pelunasan",
    },
    {
      id: "i3", number: "INV/2025/08/003", projectId: "p2",
      lines: [
        { id: "il9", item: "Jasa Liputan Event", qty: 2, unit: "hari", duration: 2, price: 3500000, ppn: true, discount: 0 },
        { id: "il10", item: "Jasa Editing Highlight", qty: 1, unit: "paket", duration: 1, price: 3000000, ppn: true, discount: 5 },
        { id: "il11", item: "Transportasi Tim", qty: 2, unit: "unit", duration: 1, price: 500000, ppn: false, discount: 0 },
      ],
      amount: 12000000, paid: 12000000, issueDate: "2025-08-13", dueDate: "2025-08-27", status: "lunas",
    },
  ],
  cash: [
    { id: "t1", date: "2025-08-01", type: "masuk", category: "modal", amount: 50000000, description: "Modal awal kas" },
    { id: "t2", date: "2025-09-04", type: "masuk", category: "pembayaran_invoice", amount: 17500000, description: "Pembayaran INV/2025/09/001", projectId: "p1", invoiceId: "i1" },
    { id: "t3", date: "2025-08-15", type: "masuk", category: "pembayaran_invoice", amount: 12000000, description: "Pembayaran INV/2025/08/003", projectId: "p2", invoiceId: "i3" },
    { id: "t4", date: "2025-09-10", type: "keluar", category: "biaya_proyek", amount: 1200000, description: "Sewa lensa tambahan", projectId: "p1" },
    { id: "t5", date: "2025-08-13", type: "keluar", category: "gaji_freelance", amount: 1500000, description: "Pembayaran Eko - liputan event", projectId: "p2", employeeId: "e3" },
    { id: "t6", date: "2025-08-13", type: "keluar", category: "gaji_freelance", amount: 1500000, description: "Pembayaran Fajar - editing", projectId: "p2", employeeId: "e4" },
    { id: "t7", date: "2025-08-31", type: "keluar", category: "gaji_bulanan", amount: 8000000, description: "Gaji Agustus - Andi", employeeId: "e1" },
    { id: "t8", date: "2025-08-31", type: "keluar", category: "gaji_bulanan", amount: 5500000, description: "Gaji Agustus - Citra", employeeId: "e2" },
    { id: "t9", date: "2025-09-05", type: "keluar", category: "biaya_non_proyek", amount: 850000, description: "Internet & listrik kantor" },
  ],
  inventory: [
    { id: "inv1", code: "CAM-001", name: "Kamera Sony A7 III", category: "Kamera", qty: 2, available: 1, unitValue: 28000000, condition: "baik" },
    { id: "inv2", code: "LEN-001", name: "Lensa 24-70mm f/2.8", category: "Lensa", qty: 2, available: 1, unitValue: 18000000, condition: "baik" },
    { id: "inv3", code: "LEN-002", name: "Lensa 70-200mm f/2.8", category: "Lensa", qty: 1, available: 1, unitValue: 22000000, condition: "baik" },
    { id: "inv4", code: "MIC-001", name: "Mic Rode Wireless GO", category: "Audio", qty: 3, available: 2, unitValue: 4500000, condition: "baik" },
    { id: "inv5", code: "TRP-001", name: "Tripod Manfrotto", category: "Tripod", qty: 4, available: 3, unitValue: 2500000, condition: "baik" },
    { id: "inv6", code: "LIT-001", name: "Lampu LED Aputure 300D", category: "Lighting", qty: 2, available: 1, unitValue: 12000000, condition: "baik" },
    { id: "inv7", code: "DRN-001", name: "Drone DJI Mavic 3", category: "Drone", qty: 1, available: 1, unitValue: 32000000, condition: "baik" },
    { id: "inv8", code: "GMB-001", name: "Gimbal Ronin RS3", category: "Stabilizer", qty: 1, available: 0, unitValue: 9500000, condition: "baik" },
  ],
  checkouts: [
    {
      id: "co1", number: "CO/2025/09/001", projectId: "p1", picEmployeeId: "e3",
      checkoutDate: "2025-09-08", expectedReturnDate: "2025-09-14",
      lines: [
        { itemId: "inv1", qty: 1, returnedQty: 0, damagedQty: 0, lostQty: 0 },
        { itemId: "inv2", qty: 1, returnedQty: 0, damagedQty: 0, lostQty: 0 },
        { itemId: "inv4", qty: 1, returnedQty: 0, damagedQty: 0, lostQty: 0 },
        { itemId: "inv5", qty: 1, returnedQty: 0, damagedQty: 0, lostQty: 0 },
        { itemId: "inv6", qty: 1, returnedQty: 0, damagedQty: 0, lostQty: 0 },
        { itemId: "inv8", qty: 1, returnedQty: 0, damagedQty: 0, lostQty: 0 },
      ],
      status: "telat",
      notes: "Untuk shooting video profil",
    },
  ],
});

let db: DB = load();
const listeners = new Set<() => void>();

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const fresh = seed();
  localStorage.setItem(KEY, JSON.stringify(fresh));
  return fresh;
}

export function getDB(): DB { return db; }
export function setDB(updater: (d: DB) => DB | void) {
  const next = JSON.parse(JSON.stringify(db)) as DB;
  const r = updater(next);
  db = (r as DB) ?? next;
  localStorage.setItem(KEY, JSON.stringify(db));
  listeners.forEach((l) => l());
}
export function resetDB() {
  db = seed();
  localStorage.setItem(KEY, JSON.stringify(db));
  listeners.forEach((l) => l());
}

export function useDB(): DB {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => db,
    () => db,
  );
}

export const uid = (p = "id") => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

// ===== Invoice helpers =====
export function lineSubtotal(line: { qty: number; duration: number; price: number; discount: number; ppn: boolean }): number {
  const base = line.qty * line.duration * line.price;
  const afterDiscount = base * (1 - line.discount / 100);
  return afterDiscount;
}
export function lineTotal(line: { qty: number; duration: number; price: number; discount: number; ppn: boolean }): number {
  const sub = lineSubtotal(line);
  return line.ppn ? sub * 1.11 : sub;
}
export function invoiceTotal(lines: Array<{ qty: number; duration: number; price: number; discount: number; ppn: boolean }>): number {
  return lines.reduce((s, l) => s + lineTotal(l), 0);
}

// ===== Domain helpers =====
export function freelanceCostFor(projectId: string, d: DB = db): number {
  const p = d.projects.find((x) => x.id === projectId);
  if (!p) return 0;
  return p.assignments.reduce((sum, a) => {
    const e = d.employees.find((x) => x.id === a.employeeId);
    if (!e || e.type !== "freelance") return sum;
    return sum + e.rate * a.qty;
  }, 0);
}
export function projectManualExpense(projectId: string, d: DB = db): number {
  const p = d.projects.find((x) => x.id === projectId);
  if (!p) return 0;
  return (p.expenses ?? []).reduce((s, e) => s + e.amount, 0);
}
export function projectExtraExpense(projectId: string, d: DB = db): number {
  // legacy: cash tx with biaya_proyek category
  return d.cash
    .filter((t) => t.projectId === projectId && t.type === "keluar" && t.category === "biaya_proyek")
    .reduce((s, t) => s + t.amount, 0);
}
export function actualProjectCost(projectId: string, d: DB = db): number {
  return freelanceCostFor(projectId, d) + projectManualExpense(projectId, d);
}
export function projectRevenue(projectId: string, d: DB = db): number {
  return d.invoices.filter((i) => i.projectId === projectId).reduce((s, i) => s + i.amount, 0);
}
export function projectPaid(projectId: string, d: DB = db): number {
  return d.invoices.filter((i) => i.projectId === projectId).reduce((s, i) => s + i.paid, 0);
}
export function cashBalance(d: DB = db): number {
  return d.cash.reduce((s, t) => s + (t.type === "masuk" ? t.amount : -t.amount), 0);
}
export function unpaidInvoicesTotal(d: DB = db): number {
  return d.invoices.reduce((s, i) => s + (i.amount - i.paid), 0);
}
export function monthlyPayrollTotal(d: DB = db): number {
  return d.employees.filter((e) => e.type === "monthly" && e.active).reduce((s, e) => s + e.rate, 0);
}
export function totalFreelanceCostActive(d: DB = db): number {
  return d.projects
    .filter((p) => p.status === "berjalan")
    .reduce((s, p) => s + freelanceCostFor(p.id, d), 0);
}
export function equipmentCurrentlyOut(d: DB = db) {
  // sum of (qty - returnedQty - lostQty) for active checkouts
  return d.checkouts
    .filter((c) => c.status !== "selesai")
    .flatMap((c) => c.lines.map((l) => ({ ...l, checkout: c })))
    .reduce((s, l) => s + (l.qty - l.returnedQty - l.lostQty), 0);
}
export function overdueCheckouts(d: DB = db) {
  const today = new Date().toISOString().slice(0, 10);
  return d.checkouts.filter(
    (c) => c.status !== "selesai" && c.expectedReturnDate < today
  );
}
