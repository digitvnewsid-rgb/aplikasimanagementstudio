import { useDB, cashBalance, unpaidInvoicesTotal, monthlyPayrollTotal, totalFreelanceCostActive, equipmentCurrentlyOut, overdueCheckouts, freelanceCostFor, actualProjectCost, projectPaid } from "../store";
import { Card, Stat, fmtIDR, Badge, fmtDate, PageHeader, Table } from "../components/ui";

export function DashboardPage({ onNavigate }: { onNavigate: (k: string) => void }) {
  const db = useDB();

  const activeProjects = db.projects.filter((p) => p.status === "berjalan");
  const unpaid = db.invoices.filter((i) => i.amount - i.paid > 0);
  const overdue = overdueCheckouts(db);
  const today = new Date().toISOString().slice(0, 10);
  const overdueInvoices = unpaid.filter((i) => i.dueDate < today);

  return (
    <div>
      <PageHeader title="Dashboard" subtitle={`Ringkasan operasional perusahaan — ${fmtDate(today)}`} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <Stat label="Saldo Kas" value={fmtIDR(cashBalance(db))} tone="green" icon="💰" hint="Total kas perusahaan" />
        <Stat label="Proyek Aktif" value={String(activeProjects.length)} tone="indigo" icon="🎬" hint={`${db.projects.length} total proyek`} />
        <Stat label="Invoice Belum Lunas" value={fmtIDR(unpaidInvoicesTotal(db))} tone="amber" icon="🧾" hint={`${unpaid.length} invoice`} />
        <Stat label="Alat Dipinjam" value={String(equipmentCurrentlyOut(db))} tone="purple" icon="📦" hint={`${overdue.length} terlambat dikembalikan`} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <Stat label="Biaya Freelance Aktif" value={fmtIDR(totalFreelanceCostActive(db))} tone="blue" icon="🧑‍🎨" hint="Dari proyek berjalan" />
        <Stat label="Payroll Bulanan" value={fmtIDR(monthlyPayrollTotal(db))} tone="slate" icon="💼" hint="Karyawan aktif" />
        <Stat label="Invoice Jatuh Tempo" value={String(overdueInvoices.length)} tone={overdueInvoices.length ? "red" : "slate"} icon="⏰" hint={fmtIDR(overdueInvoices.reduce((s,i)=>s+(i.amount-i.paid),0))} />
        <Stat label="Pengembalian Telat" value={String(overdue.length)} tone={overdue.length ? "red" : "slate"} icon="🚨" hint="Perlu tindakan" />
      </div>

      {/* Alerts */}
      {(overdue.length > 0 || overdueInvoices.length > 0) && (
        <Card className="mb-6 border-amber-300 bg-amber-50">
          <div className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <span>⚠️</span>
              <h3 className="font-semibold text-amber-900">Peringatan & Tindakan</h3>
            </div>
            <ul className="text-sm text-amber-900 space-y-1.5">
              {overdue.map((c) => {
                const proj = db.projects.find((p) => p.id === c.projectId);
                return (
                  <li key={c.id} className="flex items-start gap-2">
                    <span>•</span>
                    <span>
                      Checkout <b>{c.number}</b> ({proj?.name}) terlambat dikembalikan sejak {fmtDate(c.expectedReturnDate)}.
                      <button onClick={() => onNavigate("returns")} className="ml-2 underline font-medium">Proses pengembalian →</button>
                    </span>
                  </li>
                );
              })}
              {overdueInvoices.map((i) => {
                const proj = db.projects.find((p) => p.id === i.projectId);
                return (
                  <li key={i.id} className="flex items-start gap-2">
                    <span>•</span>
                    <span>
                      Invoice <b>{i.number}</b> ({proj?.name}) jatuh tempo {fmtDate(i.dueDate)} — {fmtIDR(i.amount - i.paid)} belum dibayar.
                      <button onClick={() => onNavigate("invoices")} className="ml-2 underline font-medium">Tindak lanjut →</button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </Card>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-semibold">Proyek Aktif</h3>
            <button onClick={() => onNavigate("projects")} className="text-xs text-indigo-600 hover:underline">Lihat semua</button>
          </div>
          <Table headers={["Proyek", "Klien", "Nilai", "Margin Aktual", "Status"]}>
            {activeProjects.length === 0 && (
              <tr><td colSpan={5} className="text-center py-8 text-slate-400 text-sm">Belum ada proyek aktif</td></tr>
            )}
            {activeProjects.map((p) => {
              const cost = actualProjectCost(p.id, db);
              const margin = p.value - cost;
              const pct = p.value > 0 ? (margin / p.value) * 100 : 0;
              const client = db.clients.find((c) => c.id === p.clientId);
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
                  <td className="px-4 py-2.5"><Badge tone="indigo">Berjalan</Badge></td>
                </tr>
              );
            })}
          </Table>
        </Card>

        <Card>
          <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-semibold">Invoice Belum Dibayar</h3>
            <button onClick={() => onNavigate("invoices")} className="text-xs text-indigo-600 hover:underline">Lihat semua</button>
          </div>
          <Table headers={["No Invoice", "Proyek", "Sisa", "Jatuh Tempo"]}>
            {unpaid.length === 0 && (
              <tr><td colSpan={4} className="text-center py-8 text-slate-400 text-sm">Semua invoice sudah lunas 🎉</td></tr>
            )}
            {unpaid.map((i) => {
              const p = db.projects.find((x) => x.id === i.projectId);
              const od = i.dueDate < today;
              return (
                <tr key={i.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-mono text-xs">{i.number}</td>
                  <td className="px-4 py-2.5 text-slate-700">{p?.name}</td>
                  <td className="px-4 py-2.5 font-medium">{fmtIDR(i.amount - i.paid)}</td>
                  <td className="px-4 py-2.5">
                    <div className={od ? "text-rose-600 font-medium" : "text-slate-700"}>{fmtDate(i.dueDate)}</div>
                    {od && <div className="text-xs text-rose-600">Lewat tempo</div>}
                  </td>
                </tr>
              );
            })}
          </Table>
        </Card>

        <Card>
          <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-semibold">Alat Sedang Dipinjam</h3>
            <button onClick={() => onNavigate("returns")} className="text-xs text-indigo-600 hover:underline">Proses pengembalian</button>
          </div>
          <Table headers={["Checkout", "Proyek", "Item", "Target Kembali"]}>
            {db.checkouts.filter((c) => c.status !== "selesai").length === 0 && (
              <tr><td colSpan={4} className="text-center py-8 text-slate-400 text-sm">Tidak ada alat dipinjam</td></tr>
            )}
            {db.checkouts.filter((c) => c.status !== "selesai").map((c) => {
              const p = db.projects.find((x) => x.id === c.projectId);
              const items = c.lines.reduce((s, l) => s + (l.qty - l.returnedQty - l.lostQty), 0);
              const od = c.expectedReturnDate < today;
              return (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-mono text-xs">{c.number}</td>
                  <td className="px-4 py-2.5">{p?.name}</td>
                  <td className="px-4 py-2.5">{items} unit</td>
                  <td className="px-4 py-2.5">
                    <div className={od ? "text-rose-600 font-medium" : "text-slate-700"}>{fmtDate(c.expectedReturnDate)}</div>
                    {od && <Badge tone="red">Telat</Badge>}
                  </td>
                </tr>
              );
            })}
          </Table>
        </Card>

        <Card>
          <div className="px-5 py-3 border-b border-slate-200">
            <h3 className="font-semibold">Ringkasan Margin Proyek</h3>
          </div>
          <Table headers={["Proyek", "Nilai", "Biaya Aktual", "Margin", "Terbayar"]}>
            {db.projects.map((p) => {
              const fc = freelanceCostFor(p.id, db);
              const cost = actualProjectCost(p.id, db);
              const margin = p.value - cost;
              const paid = projectPaid(p.id, db);
              return (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-slate-800">{p.name}</div>
                    <div className="text-xs text-slate-500">Freelance: {fmtIDR(fc)}</div>
                  </td>
                  <td className="px-4 py-2.5 text-slate-700">{fmtIDR(p.value)}</td>
                  <td className="px-4 py-2.5 text-slate-700">{fmtIDR(cost)}</td>
                  <td className={margin >= 0 ? "px-4 py-2.5 text-emerald-700 font-medium" : "px-4 py-2.5 text-rose-700 font-medium"}>{fmtIDR(margin)}</td>
                  <td className="px-4 py-2.5 text-slate-700">{fmtIDR(paid)}</td>
                </tr>
              );
            })}
          </Table>
        </Card>
      </div>
    </div>
  );
}
