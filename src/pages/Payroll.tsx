import { useMemo, useState } from "react";
import { setDB, useDB, uid, monthlyPayrollTotal } from "../store";
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Stat, Table, fmtIDR } from "../components/ui";

export function PayrollPage() {
  const db = useDB();
  const [tab, setTab] = useState<"monthly" | "freelance">("monthly");
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7));
  const [payOpen, setPayOpen] = useState<{ employeeId: string; employeeName: string; projectName: string; amount: number; projectId: string; total: number; paid: number } | null>(null);
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));

  const monthly = db.employees.filter((e) => e.type === "monthly" && e.active);
  const monthlyPaidThis = (eid: string) =>
    db.cash.filter((t) => t.category === "gaji_bulanan" && t.employeeId === eid && t.date.startsWith(period))
      .reduce((s, t) => s + t.amount, 0);

  const payMonthly = (employeeId: string, amount: number) => {
    setDB((d) => {
      const e = d.employees.find((x) => x.id === employeeId)!;
      d.cash.unshift({
        id: uid("t"), date: new Date().toISOString().slice(0, 10),
        type: "keluar", category: "gaji_bulanan", amount,
        description: `Gaji ${period} - ${e.name}`, employeeId,
      });
    });
  };

  const payFreelance = () => {
    if (!payOpen || payOpen.amount <= 0) return;
    setDB((d) => {
      const e = d.employees.find((x) => x.id === payOpen.employeeId)!;
      const p = d.projects.find((x) => x.id === payOpen.projectId)!;
      d.cash.unshift({
        id: uid("t"), date: payDate,
        type: "keluar", category: "gaji_freelance", amount: payOpen.amount,
        description: `Pembayaran freelance ${e.name} — ${p.name}`,
        employeeId: payOpen.employeeId, projectId: payOpen.projectId,
      });
    });
    setPayOpen(null);
  };

  // Freelance assignments roll-up from all projects
  const flRows = useMemo(() => {
    const rows: {
      project: string; projectId: string; projectCode: string; projectStatus: string;
      employee: string; employeeId: string; position: string;
      rate: number; qty: number; total: number; paid: number; sisa: number;
    }[] = [];
    db.projects.forEach((p) => {
      p.assignments.forEach((a) => {
        const e = db.employees.find((x) => x.id === a.employeeId);
        if (!e || e.type !== "freelance") return;
        const total = e.rate * a.qty;
        const paid = db.cash
          .filter((t) => t.category === "gaji_freelance" && t.employeeId === e.id && t.projectId === p.id)
          .reduce((s, t) => s + t.amount, 0);
        rows.push({
          project: p.name, projectId: p.id, projectCode: p.code, projectStatus: p.status,
          employee: e.name, employeeId: e.id, position: e.position,
          rate: e.rate, qty: a.qty, total, paid, sisa: total - paid,
        });
      });
    });
    return rows;
  }, [db.projects, db.employees, db.cash]);

  const totalFreelance = flRows.reduce((s, r) => s + r.total, 0);
  const totalFreelancePaid = flRows.reduce((s, r) => s + r.paid, 0);
  const pendingCount = flRows.filter((r) => r.sisa > 0).length;

  return (
    <div>
      <PageHeader title="Payroll" subtitle="Penggajian bulanan dari kas umum & pembayaran freelance per proyek" />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-5">
        <Stat label="Payroll Bulanan" value={fmtIDR(monthlyPayrollTotal(db))} tone="blue" icon="💼" hint={`${monthly.length} karyawan aktif`} />
        <Stat label="Total Freelance" value={fmtIDR(totalFreelance)} tone="purple" icon="🎨" hint="Semua proyek" />
        <Stat label="Sudah Dibayar (FL)" value={fmtIDR(totalFreelancePaid)} tone="green" icon="✅" />
        <Stat label="Belum Dibayar (FL)" value={fmtIDR(totalFreelance - totalFreelancePaid)} tone={pendingCount > 0 ? "amber" : "green"} icon="⏳" hint={`${pendingCount} penugasan`} />
      </div>

      <Card>
        <div className="border-b border-slate-200 flex">
          <button onClick={() => setTab("monthly")} className={`px-5 py-3 text-sm font-medium ${tab === "monthly" ? "border-b-2 border-indigo-600 text-indigo-700" : "text-slate-500"}`}>
            💼 Karyawan Bulanan
          </button>
          <button onClick={() => setTab("freelance")} className={`px-5 py-3 text-sm font-medium relative ${tab === "freelance" ? "border-b-2 border-indigo-600 text-indigo-700" : "text-slate-500"}`}>
            🎨 Freelance per Proyek
            {pendingCount > 0 && <span className="ml-2 bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">{pendingCount}</span>}
          </button>
        </div>

        {tab === "monthly" && (
          <>
            <div className="p-3 flex items-center gap-2 border-b border-slate-200">
              <span className="text-sm text-slate-600">Periode:</span>
              <Input type="month" value={period} onChange={(e) => setPeriod(e.target.value)} className="w-auto" />
            </div>
            {monthly.length === 0 ? <EmptyState icon="💼" title="Tidak ada karyawan bulanan" /> : (
              <Table headers={["Karyawan", "Posisi", "Gaji", "Sudah Dibayar", "Status", ""]}>
                {monthly.map((e) => {
                  const paid = monthlyPaidThis(e.id);
                  const done = paid >= e.rate;
                  return (
                    <tr key={e.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-medium">{e.name}</td>
                      <td className="px-4 py-2.5 text-slate-600">{e.position}</td>
                      <td className="px-4 py-2.5">{fmtIDR(e.rate)}</td>
                      <td className="px-4 py-2.5 text-emerald-700">{fmtIDR(paid)}</td>
                      <td className="px-4 py-2.5">{done ? <Badge tone="green">Lunas</Badge> : <Badge tone="amber">Belum</Badge>}</td>
                      <td className="px-4 py-2.5 text-right">
                        {!done && <Button size="sm" variant="success" onClick={() => payMonthly(e.id, e.rate - paid)}>Bayar Gaji</Button>}
                      </td>
                    </tr>
                  );
                })}
              </Table>
            )}
            <div className="p-3 text-xs text-slate-500 bg-slate-50">
              ℹ️ Gaji bulanan dibayarkan dari <b>kas umum</b> dan tidak mengurangi margin proyek.
            </div>
          </>
        )}

        {tab === "freelance" && (
          <>
            {/* Alur info */}
            <div className="p-3 border-b border-slate-200 bg-sky-50">
              <div className="flex items-start gap-2 text-xs text-sky-900">
                <span className="text-sm mt-0.5">💡</span>
                <div>
                  <b>Alur pembayaran freelance:</b> Ketika proyek menugaskan freelance, penugasan otomatis muncul di tabel ini.
                  Setelah finance <b>sudah transfer</b> ke rekening freelancer, klik tombol <b>"Bayar"</b> untuk mencatat
                  pengeluaran ke kas. Ini memastikan tidak ada pencatatan ganda di buku kas.
                </div>
              </div>
            </div>

            {flRows.length === 0 ? <EmptyState icon="🎨" title="Belum ada penugasan freelance" hint="Tambahkan freelance pada proyek melalui menu Manajemen Proyek." /> : (
              <Table headers={["Proyek", "Freelance", "Posisi", "Rate", "Qty", "Total", "Dibayar", "Sisa", "Status", ""]}>
                {flRows.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-xs text-slate-800">{r.project}</div>
                      <div className="text-[10px] font-mono text-slate-400">{r.projectCode}</div>
                    </td>
                    <td className="px-4 py-2.5 font-medium">{r.employee}</td>
                    <td className="px-4 py-2.5 text-slate-600 text-xs">{r.position}</td>
                    <td className="px-4 py-2.5 text-xs">{fmtIDR(r.rate)}</td>
                    <td className="px-4 py-2.5 text-center">{r.qty}</td>
                    <td className="px-4 py-2.5 font-medium">{fmtIDR(r.total)}</td>
                    <td className="px-4 py-2.5 text-emerald-700">{fmtIDR(r.paid)}</td>
                    <td className="px-4 py-2.5 font-medium">{fmtIDR(r.sisa)}</td>
                    <td className="px-4 py-2.5">
                      {r.sisa <= 0 ? <Badge tone="green">Lunas</Badge> : r.paid > 0 ? <Badge tone="amber">Sebagian</Badge> : <Badge tone="red">Belum</Badge>}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {r.sisa > 0 && (
                        <Button size="sm" variant="success" onClick={() => {
                          setPayOpen({ employeeId: r.employeeId, employeeName: r.employee, projectName: r.project, projectId: r.projectId, amount: r.sisa, total: r.total, paid: r.paid });
                          setPayDate(new Date().toISOString().slice(0, 10));
                        }}>
                          Bayar
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </Table>
            )}

            <div className="p-3 text-xs text-slate-500 bg-slate-50 flex items-start gap-2">
              <span>📌</span>
              <span>Pembayaran freelance otomatis tercatat sebagai <b>Kas Keluar — gaji_freelance</b> dan terhubung ke proyek. Biaya ini mengurangi margin proyek.</span>
            </div>
          </>
        )}
      </Card>

      {/* Payment Modal */}
      <Modal open={!!payOpen} onClose={() => setPayOpen(null)} title="Bayar Freelance">
        {payOpen && (
          <div>
            <div className="bg-slate-50 p-4 rounded-lg mb-4 text-sm space-y-2">
              <div className="flex justify-between"><span className="text-slate-500">Freelance</span><b>{payOpen.employeeName}</b></div>
              <div className="flex justify-between"><span className="text-slate-500">Proyek</span><b>{payOpen.projectName}</b></div>
              <div className="flex justify-between border-t pt-2"><span className="text-slate-500">Total Biaya</span><b>{fmtIDR(payOpen.total)}</b></div>
              <div className="flex justify-between"><span className="text-slate-500">Sudah Dibayar</span><b className="text-emerald-700">{fmtIDR(payOpen.paid)}</b></div>
              <div className="flex justify-between"><span className="text-slate-500">Sisa</span><b className="text-amber-700">{fmtIDR(payOpen.total - payOpen.paid)}</b></div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Jumlah Pembayaran (Rp)">
                <Input type="number" value={payOpen.amount} min={1} onChange={(e) => setPayOpen({ ...payOpen, amount: +e.target.value })} />
              </Field>
              <Field label="Tanggal Transfer">
                <Input type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} />
              </Field>
            </div>

            <div className="mt-3 p-2.5 bg-sky-50 border border-sky-100 rounded-lg text-xs text-sky-800">
              ℹ️ Setelah diklik "Catat Pembayaran", jumlah ini akan otomatis masuk ke <b>Kas Keluar</b> sebagai "gaji_freelance" dan terhubung ke proyek <b>{payOpen.projectName}</b>.
            </div>

            <div className="flex justify-end gap-2 mt-5">
              <Button variant="secondary" onClick={() => setPayOpen(null)}>Batal</Button>
              <Button variant="success" onClick={payFreelance}>Catat Pembayaran</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
