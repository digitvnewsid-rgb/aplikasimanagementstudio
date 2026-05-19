import { useMemo, useState } from "react";
import { setDB, useDB, uid, cashBalance } from "../store";
import type { CashTx, TxCategory, TxType } from "../types";
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Stat, Table, Textarea, fmtDate, fmtIDR } from "../components/ui";

const catLabel: Record<TxCategory, string> = {
  pembayaran_invoice: "Pembayaran Invoice",
  biaya_proyek: "Biaya Proyek",
  biaya_non_proyek: "Biaya Non-Proyek",
  gaji_bulanan: "Gaji Bulanan",
  gaji_freelance: "Gaji Freelance",
  modal: "Modal",
  lain_lain: "Lain-lain",
};

const empty = (): Omit<CashTx, "id"> => ({
  date: new Date().toISOString().slice(0, 10),
  type: "keluar",
  category: "biaya_non_proyek",
  amount: 0,
  description: "",
});

export function CashPage() {
  const db = useDB();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Omit<CashTx, "id">>(empty());
  const [filter, setFilter] = useState<"all" | TxType>("all");
  const [catFilter, setCatFilter] = useState<"all" | TxCategory>("all");

  const openNew = () => { setForm(empty()); setOpen(true); };
  const save = () => {
    if (form.amount <= 0) return alert("Jumlah harus > 0");
    if (!form.description) return alert("Deskripsi wajib");
    setDB((d) => { d.cash.unshift({ id: uid("t"), ...form }); });
    setOpen(false);
  };
  const del = (t: CashTx) => {
    if (!confirm("Hapus transaksi?")) return;
    setDB((d) => { d.cash = d.cash.filter((x) => x.id !== t.id); });
  };

  const filtered = useMemo(() => db.cash.filter((t) =>
    (filter === "all" || t.type === filter) && (catFilter === "all" || t.category === catFilter)
  ).sort((a, b) => b.date.localeCompare(a.date)), [db.cash, filter, catFilter]);

  const masuk = db.cash.filter((t) => t.type === "masuk").reduce((s, t) => s + t.amount, 0);
  const keluar = db.cash.filter((t) => t.type === "keluar").reduce((s, t) => s + t.amount, 0);

  return (
    <div>
      <PageHeader title="Kas & Transaksi" subtitle="Akunting kas masuk dan kas keluar" action={
        <Button onClick={openNew}>+ Transaksi Baru</Button>
      } />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        <Stat label="Saldo Kas" value={fmtIDR(cashBalance(db))} tone="green" icon="💰" />
        <Stat label="Total Kas Masuk" value={fmtIDR(masuk)} tone="blue" icon="⬇️" />
        <Stat label="Total Kas Keluar" value={fmtIDR(keluar)} tone="red" icon="⬆️" />
      </div>

      <Card>
        <div className="p-3 border-b border-slate-200 flex flex-wrap gap-2 items-center">
          <Select value={filter} onChange={(e) => setFilter(e.target.value as never)} className="w-auto">
            <option value="all">Semua Tipe</option>
            <option value="masuk">Kas Masuk</option>
            <option value="keluar">Kas Keluar</option>
          </Select>
          <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value as never)} className="w-auto">
            <option value="all">Semua Kategori</option>
            {Object.entries(catLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </div>
        {filtered.length === 0 ? <EmptyState icon="💵" title="Belum ada transaksi" /> : (
          <Table headers={["Tanggal", "Tipe", "Kategori", "Deskripsi", "Proyek", "Jumlah", ""]}>
            {filtered.map((t) => {
              const p = t.projectId ? db.projects.find((x) => x.id === t.projectId) : null;
              return (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 text-slate-700">{fmtDate(t.date)}</td>
                  <td className="px-4 py-2.5">
                    {t.type === "masuk" ? <Badge tone="green">Masuk</Badge> : <Badge tone="red">Keluar</Badge>}
                  </td>
                  <td className="px-4 py-2.5 text-slate-700">{catLabel[t.category]}</td>
                  <td className="px-4 py-2.5">{t.description}</td>
                  <td className="px-4 py-2.5 text-slate-600 text-xs">{p?.name ?? "-"}</td>
                  <td className={"px-4 py-2.5 font-medium " + (t.type === "masuk" ? "text-emerald-700" : "text-rose-700")}>
                    {t.type === "masuk" ? "+" : "−"} {fmtIDR(t.amount)}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Button size="sm" variant="ghost" onClick={() => del(t)} className="text-rose-600">Hapus</Button>
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Transaksi Baru">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tanggal"><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
          <Field label="Tipe">
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as TxType })}>
              <option value="masuk">Kas Masuk</option>
              <option value="keluar">Kas Keluar</option>
            </Select>
          </Field>
          <Field label="Kategori">
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as TxCategory })}>
              {Object.entries(catLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
          <Field label="Jumlah (Rp)"><Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: +e.target.value })} /></Field>
          {(form.category === "biaya_proyek" || form.category === "gaji_freelance") && (
            <div className="col-span-2"><Field label="Proyek terkait" hint="Akan dibebankan ke biaya proyek (mengurangi margin)">
              <Select value={form.projectId ?? ""} onChange={(e) => setForm({ ...form, projectId: e.target.value || undefined })}>
                <option value="">— Tidak ada —</option>
                {db.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </Field></div>
          )}
          {form.category === "gaji_bulanan" && (
            <div className="col-span-2"><Field label="Karyawan" hint="Gaji bulanan dari kas umum, tidak mengurangi margin proyek">
              <Select value={form.employeeId ?? ""} onChange={(e) => setForm({ ...form, employeeId: e.target.value || undefined })}>
                <option value="">— Pilih —</option>
                {db.employees.filter((x) => x.type === "monthly").map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </Select>
            </Field></div>
          )}
          <div className="col-span-2"><Field label="Deskripsi"><Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field></div>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
          <Button onClick={save}>Simpan</Button>
        </div>
      </Modal>
    </div>
  );
}
