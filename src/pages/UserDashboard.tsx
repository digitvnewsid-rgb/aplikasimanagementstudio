import { useDB, cashBalance, unpaidInvoicesTotal, monthlyPayrollTotal, totalFreelanceCostActive, equipmentCurrentlyOut, overdueCheckouts, actualProjectCost } from "../store";
import { Card, Stat, fmtIDR, Badge, fmtDate, Table, Button } from "../components/ui";
import type { User } from "../types";
import { ROLE_LABELS, ROLE_THEME, ROLE_ACCESS } from "../components/Layout";
import { buildReportData } from "../lib/reporting";
import { exportReportExcel, exportReportPdf } from "../lib/export";

export function UserDashboard({ user, onNavigate }: { user: User; onNavigate: (k: string) => void }) {
  const db = useDB();

  const activeProjects = db.projects.filter((p) => p.status === "berjalan");
  const unpaid = db.invoices.filter((i) => i.amount - i.paid > 0);
  const overdue = overdueCheckouts(db);
  const today = new Date().toISOString().slice(0, 10);
  const overdueInvoices = unpaid.filter((i) => i.dueDate < today);
  const theme = ROLE_THEME[user.role] ?? ROLE_THEME.admin;
  const access = ROLE_ACCESS[user.role] ?? [];

  const quickLinks = [
    { key: "clients", label: "Klien", icon: "🤝", show: access.includes("clients") },
    { key: "projects", label: "Proyek", icon: "🎬", show: access.includes("projects") },
    { key: "inventory", label: "Inventaris", icon: "📦", show: access.includes("inventory") },
    { key: "checkout", label: "Checkout Alat", icon: "🛒", show: access.includes("checkout") },
    { key: "returns", label: "Pengembalian", icon: "↩️", show: access.includes("returns") },
    { key: "invoices", label: "Invoice", icon: "🧾", show: access.includes("invoices") },
    { key: "cash", label: "Kas", icon: "💵", show: access.includes("cash") },
    { key: "payroll", label: "Payroll", icon: "💼", show: access.includes("payroll") },
    { key: "reports", label: "Laporan", icon: "📈", show: access.includes("reports") },
    { key: "users", label: "User & Akses", icon: "🔐", show: access.includes("users") },
  ].filter((l) => l.show);

  const period = new Date().toISOString().slice(0, 7);
  const exportCards = [
    access.includes("reports") ? { label: "Laporan Accounting Bulanan", kind: "accounting" as const } : null,
    access.includes("projects") ? { label: "Laporan Project Bulanan", kind: "project" as const } : null,
    access.includes("payroll") ? { label: "Laporan Payroll Bulanan", kind: "payroll" as const } : null,
    access.includes("inventory") ? { label: "Laporan Inventory", kind: "inventory" as const } : null,
  ].filter(Boolean) as Array<{ label: string; kind: "project" | "payroll" | "accounting" | "inventory" }>;

  return (
    <div>
      {/* Welcome header */}
      <div className={`rounded-xl p-6 mb-6 ${theme.bg} border ${theme.color.includes("purple") ? "border-purple-200" : theme.color.includes("indigo") ? "border-indigo-200" : theme.color.includes("emerald") ? "border-emerald-200" : theme.color.includes("amber") ? "border-amber-200" : "border-cyan-200"} flex items-start justify-between flex-wrap gap-4`}>
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className={`w-12 h-12 rounded-full ${theme.bg} grid place-items-center text-xl font-bold ${theme.color}`}>
              {user.name.charAt(0)}
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-900">
                Selamat datang, {user.name.split(" ")[0]}!
              </h1>
              <p className="text-sm text-slate-500">
                Anda login sebagai <span className={`font-medium ${theme.color}`}>{ROLE_LABELS[user.role]}</span>
              </p>
            </div>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          {quickLinks.slice(0, 5).map((l) => (
              <button key={l.key} onClick={() => onNavigate(l.key)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-white border hover:bg-white/80 transition">
                {l.icon} {l.label}
              </button>
          ))}
        </div>
      </div>

      {/* Role-specific widgets */}
      {user.role === "super_admin" && (
        <div className="mb-4">
          <Card className="border-purple-200">
            <div className="px-5 py-3 border-b border-purple-100 flex items-center gap-2">
              <span>👑</span>
              <span className="font-semibold text-purple-900">Panel Super Admin</span>
            </div>
            <div className="p-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Stat label="Total Pengguna" value={String(db.users.length)} tone="purple" icon="🔐" hint={`${db.users.filter((u) => u.active).length} aktif`} />
              <Stat label="Saldo Kas" value={fmtIDR(cashBalance(db))} tone="green" icon="💰" />
              <Stat label="Proyek Aktif" value={String(activeProjects.length)} tone="indigo" icon="🎬" />
              <Stat label="Invoice Belum Lunas" value={fmtIDR(unpaidInvoicesTotal(db))} tone="amber" icon="🧾" />
            </div>
            <div className="px-5 py-3 border-t border-purple-100">
              <button onClick={() => onNavigate("users")} className="text-sm text-purple-700 hover:underline">
                Kelola pengguna & hak akses →
              </button>
            </div>
          </Card>
        </div>
      )}

      {user.role === "admin" && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          <Stat label="Saldo Kas" value={fmtIDR(cashBalance(db))} tone="green" icon="💰" />
          <Stat label="Proyek Aktif" value={String(activeProjects.length)} tone="indigo" icon="🎬" />
          <Stat label="Invoice Belum Lunas" value={fmtIDR(unpaidInvoicesTotal(db))} tone="amber" icon="🧾" />
          <Stat label="Alat Dipinjam" value={String(equipmentCurrentlyOut(db))} tone="purple" icon="📦" />
        </div>
      )}

      {user.role === "project_manager" && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
          <Stat label="Proyek Aktif" value={String(activeProjects.length)} tone="indigo" icon="🎬" hint="Yang Anda tangani" />
          <Stat label="Total Nilai Proyek" value={fmtIDR(activeProjects.reduce((s, p) => s + p.value, 0))} tone="green" icon="💰" />
          <Stat label="Alat Dipinjam" value={String(equipmentCurrentlyOut(db))} tone="amber" icon="📦" hint={`${overdue.length} telat`} />
        </div>
      )}

      {user.role === "finance" && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          <Stat label="Saldo Kas" value={fmtIDR(cashBalance(db))} tone="green" icon="💰" />
          <Stat label="Invoice Belum Lunas" value={fmtIDR(unpaidInvoicesTotal(db))} tone="amber" icon="🧾" hint={`${unpaid.length} invoice`} />
          <Stat label="Payroll Bulanan" value={fmtIDR(monthlyPayrollTotal(db))} tone="blue" icon="💼" />
          <Stat label="Biaya Freelance" value={fmtIDR(totalFreelanceCostActive(db))} tone="purple" icon="🎨" />
        </div>
      )}

      {user.role === "inventory_staff" && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
          <Stat label="Total Item" value={String(db.inventory.length)} tone="blue" icon="📦" />
          <Stat label="Alat Dipinjam" value={String(equipmentCurrentlyOut(db))} tone="amber" icon="🛒" />
          <Stat label="Pengembalian Telat" value={String(overdue.length)} tone="red" icon="🚨" />
        </div>
      )}

      {/* Alerts */}
      {(overdue.length > 0 || overdueInvoices.length > 0) && (
        <Card className="mb-6 border-amber-300 bg-amber-50">
          <div className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <span>⚠️</span>
              <h3 className="font-semibold text-amber-900">Peringatan & Tindakan Perlu Segera</h3>
            </div>
            <ul className="text-sm text-amber-900 space-y-1.5">
              {overdue.slice(0, 3).map((c) => {
                const proj = db.projects.find((p) => p.id === c.projectId);
                return (
                  <li key={c.id} className="flex items-start gap-2">
                    <span>•</span>
                    <span>
                      Checkout <b>{c.number}</b> ({proj?.name}) — terlambat sejak {fmtDate(c.expectedReturnDate)}.
                      {access.includes("returns") && <button onClick={() => onNavigate("returns")} className="ml-2 underline font-medium">Proses →</button>}
                    </span>
                  </li>
                );
              })}
              {overdueInvoices.slice(0, 3).map((i) => {
                const proj = db.projects.find((p) => p.id === i.projectId);
                return (
                  <li key={i.id} className="flex items-start gap-2">
                    <span>•</span>
                    <span>
                      Invoice <b>{i.number}</b> ({proj?.name}) — {fmtIDR(i.amount - i.paid)} belum dibayar, jatuh tempo {fmtDate(i.dueDate)}.
                      {access.includes("invoices") && <button onClick={() => onNavigate("invoices")} className="ml-2 underline font-medium">Tindak lanjut →</button>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </Card>
      )}

      {/* Quick access grid */}
      <h3 className="font-semibold text-slate-800 mb-3">Akses Cepat</h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
        {quickLinks.map((l) => (
          <button key={l.key} onClick={() => onNavigate(l.key)}
            className="p-4 rounded-xl bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-md transition text-left">
            <div className="text-2xl mb-1">{l.icon}</div>
            <div className="font-medium text-sm">{l.label}</div>
          </button>
        ))}
      </div>

      {exportCards.length > 0 && (
        <Card className="mb-6">
          <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between flex-wrap gap-3">
            <div>
              <h3 className="font-semibold">Ekspor Cepat Dashboard</h3>
              <div className="text-xs text-slate-500 mt-0.5">Unduh PDF atau Excel langsung dari dashboard untuk periode {period}</div>
            </div>
            {access.includes("reports") && (
              <button onClick={() => onNavigate("reports")} className="text-xs text-indigo-600 hover:underline">Buka modul laporan</button>
            )}
          </div>
          <div className="p-4 grid md:grid-cols-2 gap-3">
            {exportCards.map((card) => {
              const report = buildReportData(db, card.kind, { period });
              return (
                <div key={card.kind} className="rounded-xl border border-slate-200 p-4 bg-slate-50">
                  <div className="font-medium text-slate-800">{card.label}</div>
                  <div className="text-xs text-slate-500 mt-1 mb-3">Siap untuk presentasi internal atau laporan investor bulanan.</div>
                  <div className="flex gap-2 flex-wrap">
                    <Button size="sm" variant="secondary" onClick={() => exportReportPdf(report)}>Export PDF</Button>
                    <Button size="sm" variant="success" onClick={() => exportReportExcel(report)}>Export Excel</Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Active projects table (for relevant roles) */}
      {(access.includes("projects") || access.includes("dashboard")) && activeProjects.length > 0 && (
        <Card>
          <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-semibold">Proyek Aktif</h3>
            {access.includes("projects") && <button onClick={() => onNavigate("projects")} className="text-xs text-indigo-600 hover:underline">Lihat semua</button>}
          </div>
          <Table headers={["Proyek", "Klien", "Nilai", "Margin Aktual", "Status"]}>
            {activeProjects.slice(0, 5).map((p) => {
              const cost = actualProjectCost(p.id, db);
              const margin = p.value - cost;
              const pct = p.value > 0 ? (margin / p.value) * 100 : 0;
              const client = db.clients.find((c) => c.id === p.clientId);
              const statusColors = { draft: "slate", berjalan: "indigo", selesai: "green", batal: "red" };
              return (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-slate-800">{p.name}</div>
                    <div className="text-xs text-slate-500">{p.code}</div>
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">{client?.name ?? "-"}</td>
                  <td className="px-4 py-2.5 text-slate-700">{fmtIDR(p.value)}</td>
                  <td className="px-4 py-2.5">
                    <div className={margin >= 0 ? "text-emerald-700 font-medium" : "text-rose-700 font-medium"}>{fmtIDR(margin)}</div>
                    <div className="text-xs text-slate-500">{pct.toFixed(1)}%</div>
                  </td>
                  <td className="px-4 py-2.5"><Badge tone={statusColors[p.status] as "slate" | "indigo" | "green" | "red"}>{p.status === "berjalan" ? "Berjalan" : p.status}</Badge></td>
                </tr>
              );
            })}
          </Table>
        </Card>
      )}
    </div>
  );
}
