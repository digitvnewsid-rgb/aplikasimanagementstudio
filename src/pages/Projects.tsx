import { useMemo, useState } from "react";
import { setDB, useDB, uid, freelanceCostFor, projectManualExpense, projectPaid, projectRevenue } from "../store";
import type { ExpenseCategory, Project, ProjectAssignment, ProjectExpense, ProjectStatus } from "../types";
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Table, Textarea, fmtIDR, fmtDate } from "../components/ui";

const STATUS_TONE: Record<ProjectStatus, "slate" | "indigo" | "green" | "red"> = {
  draft: "slate", berjalan: "indigo", selesai: "green", batal: "red",
};
const STATUS_LABEL: Record<ProjectStatus, string> = {
  draft: "Draft", berjalan: "Berjalan", selesai: "Selesai", batal: "Batal",
};

export const EXPENSE_CATEGORIES: { value: ExpenseCategory; label: string; icon: string; color: string }[] = [
  { value: "transport", label: "Transportasi", icon: "🚗", color: "bg-blue-100 text-blue-700" },
  { value: "makan", label: "Makan & Minum", icon: "🍱", color: "bg-amber-100 text-amber-700" },
  { value: "cemilan", label: "Cemilan & Kopi", icon: "☕", color: "bg-orange-100 text-orange-700" },
  { value: "bahan", label: "Bahan / Material", icon: "📦", color: "bg-stone-100 text-stone-700" },
  { value: "sewa_alat", label: "Sewa Alat Studio", icon: "🎥", color: "bg-purple-100 text-purple-700" },
  { value: "editor", label: "Jasa Editor", icon: "✂️", color: "bg-pink-100 text-pink-700" },
  { value: "kreatif", label: "Konten / Musik Kreatif", icon: "🎵", color: "bg-violet-100 text-violet-700" },
  { value: "musik", label: "Lisensi Musik", icon: "🎶", color: "bg-fuchsia-100 text-fuchsia-700" },
  { value: "lisensi", label: "Lisensi Software", icon: "💻", color: "bg-cyan-100 text-cyan-700" },
  { value: "tool", label: "Tool / Aplikasi", icon: "🛠️", color: "bg-teal-100 text-teal-700" },
  { value: "komunikasi", label: "Komunikasi & Internet", icon: "📱", color: "bg-sky-100 text-sky-700" },
  { value: "lain", label: "Lainnya", icon: "📋", color: "bg-slate-100 text-slate-700" },
];

const catLabel = (c: ExpenseCategory) =>
  EXPENSE_CATEGORIES.find((x) => x.value === c)?.label ?? c;
const catIcon = (c: ExpenseCategory) =>
  EXPENSE_CATEGORIES.find((x) => x.value === c)?.icon ?? "📋";
const catColor = (c: ExpenseCategory) =>
  EXPENSE_CATEGORIES.find((x) => x.value === c)?.color ?? "bg-slate-100 text-slate-700";

const empty = (): Omit<Project, "id" | "createdAt"> => ({
  code: "PRJ-" + new Date().getFullYear() + "-" + String(Math.floor(Math.random() * 999) + 1).padStart(3, "0"),
  name: "", clientId: "", value: 0, estimatedCost: 0, status: "draft",
  startDate: new Date().toISOString().slice(0, 10),
  endDate: new Date().toISOString().slice(0, 10),
  description: "",
  assignments: [],
  expenses: [],
});

const emptyExpense = (): Omit<ProjectExpense, "id"> => ({
  category: "transport",
  description: "",
  amount: 0,
  date: new Date().toISOString().slice(0, 10),
});

export function ProjectsPage() {
  const db = useDB();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [form, setForm] = useState(empty());
  const [detail, setDetail] = useState<Project | null>(null);
  const [filter, setFilter] = useState<"all" | ProjectStatus>("all");
  const [tab, setTab] = useState<"freelance" | "expense">("freelance");

  // --- sync cash state ---
  const [syncOpen, setSyncOpen] = useState<Project | null>(null);
  const [syncIncomeChecked, setSyncIncomeChecked] = useState(true);
  const [syncIncomeOption, setSyncIncomeOption] = useState<"margin" | "value">("margin");
  const [syncExpenseChecked, setSyncExpenseChecked] = useState(true);
  const [syncDate, setSyncDate] = useState(new Date().toISOString().slice(0, 10));

  const openSyncCash = (p: Project) => {
    setSyncOpen(p);
    setSyncIncomeChecked(true);
    setSyncIncomeOption("margin");
    setSyncExpenseChecked(true);
    setSyncDate(new Date().toISOString().slice(0, 10));
  };

  const processSyncCash = () => {
    if (!syncOpen) return;
    const me = projectManualExpense(syncOpen.id, db);
    const fc = freelanceCostFor(syncOpen.id, db);
    const totalCostAll = fc + me;
    const margin = syncOpen.value - totalCostAll;

    const incomeAmount = syncIncomeOption === "margin" ? margin : syncOpen.value;
    const incomeDesc = syncIncomeOption === "margin"
      ? `Pemasukan Margin Proyek — ${syncOpen.name}`
      : `Pemasukan Nilai Kontrak Proyek — ${syncOpen.name}`;

    setDB((d) => {
      if (syncIncomeChecked && incomeAmount > 0) {
        d.cash.unshift({
          id: uid("t"),
          date: syncDate,
          type: "masuk",
          category: "pembayaran_invoice",
          amount: incomeAmount,
          description: incomeDesc,
          projectId: syncOpen.id,
        });
      }
      // Hanya biaya manual (non-freelance) yang diinput ke kas dari sini.
      // Biaya freelance dibayarkan melalui modul Payroll agar tidak double.
      if (syncExpenseChecked && me > 0) {
        d.cash.unshift({
          id: uid("t"),
          date: syncDate,
          type: "keluar",
          category: "biaya_proyek",
          amount: me,
          description: `Biaya Operasional Proyek (Non-Freelance) — ${syncOpen.name}`,
          projectId: syncOpen.id,
        });
      }
    });

    alert("Pencatatan kas berhasil! Biaya freelance dibayarkan terpisah melalui modul Payroll.");
    setSyncOpen(null);
  };

  // --- form actions ---
  const openNew = () => {
    setEditing(null);
    setForm({ ...empty(), clientId: db.clients[0]?.id ?? "" });
    setTab("freelance");
    setOpen(true);
  };
  const openEdit = (p: Project) => {
    setEditing(p);
    setForm({
      code: p.code, name: p.name, clientId: p.clientId,
      value: p.value, estimatedCost: p.estimatedCost, status: p.status,
      startDate: p.startDate, endDate: p.endDate, description: p.description,
      assignments: [...p.assignments],
      expenses: [...(p.expenses ?? [])],
    });
    setTab("freelance");
    setOpen(true);
  };
  const save = () => {
    if (!form.name || !form.clientId) return alert("Nama proyek & klien wajib diisi");
    setDB((d) => {
      if (editing) {
        const i = d.projects.findIndex((x) => x.id === editing.id);
        d.projects[i] = { ...d.projects[i], ...form };
      } else {
        d.projects.unshift({ id: uid("p"), createdAt: new Date().toISOString().slice(0, 10), ...form });
      }
    });
    setOpen(false);
  };
  const del = (p: Project) => {
    if (db.invoices.some((i) => i.projectId === p.id)) return alert("Proyek memiliki invoice, tidak bisa dihapus.");
    if (!confirm(`Hapus proyek ${p.name}?`)) return;
    setDB((d) => { d.projects = d.projects.filter((x) => x.id !== p.id); });
  };

  // --- assignment actions ---
  const addAssignment = () => {
    const fl = db.employees.filter((e) => e.type === "freelance" && e.active);
    if (!fl.length) return alert("Tidak ada freelance aktif");
    setForm({ ...form, assignments: [...form.assignments, { employeeId: fl[0].id, qty: 1 }] });
  };
  const updateAssignment = (i: number, a: Partial<ProjectAssignment>) => {
    const arr = [...form.assignments]; arr[i] = { ...arr[i], ...a }; setForm({ ...form, assignments: arr });
  };
  const removeAssignment = (i: number) => {
    setForm({ ...form, assignments: form.assignments.filter((_, x) => x !== i) });
  };

  // --- expense actions ---
  const addExpense = () => {
    setForm({ ...form, expenses: [...form.expenses, { id: uid("ex"), ...emptyExpense() }] });
    setTab("expense");
  };
  const updateExpense = (i: number, e: Partial<ProjectExpense>) => {
    const arr = [...form.expenses]; arr[i] = { ...arr[i], ...e }; setForm({ ...form, expenses: arr });
  };
  const removeExpense = (i: number) => {
    setForm({ ...form, expenses: form.expenses.filter((_, x) => x !== i) });
  };

  const filtered = db.projects.filter((p) => filter === "all" || p.status === filter);

  const formFreelanceCost = useMemo(() =>
    form.assignments.reduce((s, a) => {
      const e = db.employees.find((x) => x.id === a.employeeId);
      return s + (e ? e.rate * a.qty : 0);
    }, 0), [form.assignments, db.employees]);

  const formExpenseTotal = useMemo(() =>
    form.expenses.reduce((s, e) => s + e.amount, 0), [form.expenses]);

  const formTotalCost = formFreelanceCost + formExpenseTotal;
  const formMargin = form.value - formTotalCost;
  const formMarginPct = form.value > 0 ? ((formMargin / form.value) * 100) : 0;

  return (
    <div>
      <PageHeader
        title="Manajemen Proyek"
        subtitle="Kelola proyek dengan penugasan freelance dan biaya manual seperti transport, makan, sewa alat, dll."
        action={<Button onClick={openNew} disabled={db.clients.length === 0}>+ Proyek Baru</Button>}
      />

      <Card>
        <div className="p-3 border-b border-slate-200 flex gap-2 flex-wrap">
          {(["all", "draft", "berjalan", "selesai", "batal"] as const).map((t) => (
            <button key={t} onClick={() => setFilter(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg ${filter === t ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"}`}>
              {t === "all" ? "Semua" : STATUS_LABEL[t]}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? <EmptyState icon="🎬" title="Belum ada proyek" hint="Klik '+ Proyek Baru' untuk membuat." /> : (
          <Table headers={["Kode", "Proyek", "Klien", "Nilai", "Biaya Freelance", "Biaya Manual", "Biaya Total", "Margin Aktual", "Status", ""]}>
            {filtered.map((p) => {
              const client = db.clients.find((c) => c.id === p.clientId);
              const fc = freelanceCostFor(p.id, db);
              const me = projectManualExpense(p.id, db);
              const tc = fc + me;
              const margin = p.value - tc;
              const pct = p.value > 0 ? (margin / p.value) * 100 : 0;
              return (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-mono text-xs">{p.code}</td>
                  <td className="px-4 py-2.5">
                    <button onClick={() => setDetail(p)} className="font-medium text-indigo-700 hover:underline text-left">{p.name}</button>
                    <div className="text-xs text-slate-500">{fmtDate(p.startDate)} → {fmtDate(p.endDate)}</div>
                  </td>
                  <td className="px-4 py-2.5 text-slate-700">{client?.name ?? "-"}</td>
                  <td className="px-4 py-2.5">{fmtIDR(p.value)}</td>
                  <td className="px-4 py-2.5 text-slate-700">{fmtIDR(fc)}</td>
                  <td className="px-4 py-2.5 text-slate-700">{fmtIDR(me)}</td>
                  <td className="px-4 py-2.5 font-medium">{fmtIDR(tc)}</td>
                  <td className="px-4 py-2.5">
                    <div className={margin >= 0 ? "text-emerald-700 font-medium" : "text-rose-700 font-medium"}>{fmtIDR(margin)}</div>
                    <div className="text-xs text-slate-500">{pct.toFixed(1)}%</div>
                  </td>
                  <td className="px-4 py-2.5"><Badge tone={STATUS_TONE[p.status]}>{STATUS_LABEL[p.status]}</Badge></td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <Button size="sm" variant="success" onClick={() => openSyncCash(p)}>💵 Input Kas</Button>
                    <Button size="sm" variant="ghost" onClick={() => setDetail(p)}>Detail</Button>
                    <Button size="sm" variant="ghost" onClick={() => openEdit(p)}>Edit</Button>
                    <Button size="sm" variant="ghost" onClick={() => del(p)} className="text-rose-600">Hapus</Button>
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>

      {/* Project Form Modal */}
      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit Proyek" : "Proyek Baru"} size="xl">
        <div className="grid grid-cols-2 gap-3 mb-4">
          <Field label="Kode Proyek"><Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field>
          <Field label="Status">
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}>
              <option value="draft">Draft</option>
              <option value="berjalan">Berjalan</option>
              <option value="selesai">Selesai</option>
              <option value="batal">Batal</option>
            </Select>
          </Field>
          <div className="col-span-2"><Field label="Nama Proyek"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field></div>
          <div className="col-span-2"><Field label="Klien">
            <Select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
              {db.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field></div>
          <Field label="Nilai Kontrak (Rp)"><Input type="number" value={form.value} onChange={(e) => setForm({ ...form, value: +e.target.value })} /></Field>
          <Field label="Estimasi Biaya (Rp)"><Input type="number" value={form.estimatedCost} onChange={(e) => setForm({ ...form, estimatedCost: +e.target.value })} /></Field>
          <Field label="Tanggal Mulai"><Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></Field>
          <Field label="Tanggal Selesai"><Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></Field>
          <div className="col-span-2"><Field label="Deskripsi"><Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field></div>
        </div>

        {/* Tabs */}
        <div className="border-b border-slate-200 mb-4">
          <div className="flex gap-1">
            <button onClick={() => setTab("freelance")}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition ${tab === "freelance" ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
              👤 Penugasan Freelance
              <span className="ml-1.5 text-xs bg-slate-100 rounded-full px-1.5 py-0.5">{form.assignments.length}</span>
            </button>
            <button onClick={() => setTab("expense")}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition ${tab === "expense" ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
              📋 Biaya Manual
              <span className="ml-1.5 text-xs bg-slate-100 rounded-full px-1.5 py-0.5">{form.expenses.length}</span>
            </button>
          </div>
        </div>

        {/* Freelance Tab */}
        {tab === "freelance" && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <div>
                <h4 className="font-semibold text-sm">Penugasan Freelance</h4>
                <p className="text-xs text-slate-500">Biaya otomatis dihitung dari rate × qty penugasan</p>
              </div>
              <Button size="sm" variant="secondary" onClick={addAssignment}>+ Tambah Freelance</Button>
            </div>
            {form.assignments.length === 0 && <div className="text-sm text-slate-400 py-6 text-center border-2 border-dashed border-slate-200 rounded-lg">Belum ada penugasan freelance. Klik "+ Tambah Freelance"</div>}
            {form.assignments.map((a, i) => {
              const e = db.employees.find((x) => x.id === a.employeeId);
              return (
                <div key={i} className="grid grid-cols-12 gap-2 mb-2 items-end">
                  <div className="col-span-5">
                    <div className="text-xs text-slate-500 mb-1">Freelance</div>
                    <Select value={a.employeeId} onChange={(ev) => updateAssignment(i, { employeeId: ev.target.value })}>
                      {db.employees.filter((x) => x.type === "freelance").map((x) => (
                        <option key={x.id} value={x.id}>{x.name} ({x.position})</option>
                      ))}
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <div className="text-xs text-slate-500 mb-1">Qty / Hari</div>
                    <Input type="number" value={a.qty} min={1} onChange={(ev) => updateAssignment(i, { qty: +ev.target.value })} />
                  </div>
                  <div className="col-span-3">
                    <div className="text-xs text-slate-500 mb-1">Rate &amp; Subtotal</div>
                    <div className="text-xs text-slate-600">@ {fmtIDR(e?.rate ?? 0)} → <b>{fmtIDR((e?.rate ?? 0) * a.qty)}</b></div>
                  </div>
                  <div className="col-span-2 text-right">
                    <Button size="sm" variant="ghost" onClick={() => removeAssignment(i)} className="text-rose-600">Hapus</Button>
                  </div>
                </div>
              );
            })}
            {form.assignments.length > 0 && (
              <div className="mt-2 p-3 bg-indigo-50 rounded-lg flex justify-between">
                <span className="text-sm text-indigo-700">Total biaya freelance:</span>
                <span className="font-semibold text-indigo-800">{fmtIDR(formFreelanceCost)}</span>
              </div>
            )}
          </div>
        )}

        {/* Expense Tab */}
        {tab === "expense" && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <div>
                <h4 className="font-semibold text-sm">Biaya Manual Proyek</h4>
                <p className="text-xs text-slate-500">Transport, makan, sewa alat, lisensi, jasa editor, dan biaya operasional lain</p>
              </div>
              <Button size="sm" variant="secondary" onClick={addExpense}>+ Tambah Biaya</Button>
            </div>

            {/* Category legend */}
            <div className="flex flex-wrap gap-1.5 mb-3">
              {EXPENSE_CATEGORIES.map((c) => (
                <span key={c.value} className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full ${c.color}`}>
                  <span>{c.icon}</span>{c.label}
                </span>
              ))}
            </div>

            {form.expenses.length === 0 && (
              <div className="text-sm text-slate-400 py-6 text-center border-2 border-dashed border-slate-200 rounded-lg">
                Belum ada biaya manual. Klik "+ Tambah Biaya" untuk mencatat transport, makan, sewa alat, dll.
              </div>
            )}

            {form.expenses.map((e, i) => (
              <div key={e.id} className="border border-slate-200 rounded-lg p-3 mb-2 bg-white">
                <div className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-3">
                    <div className="text-xs text-slate-500 mb-1">Kategori</div>
                    <Select value={e.category} onChange={(ev) => updateExpense(i, { category: ev.target.value as ExpenseCategory })}>
                      {EXPENSE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.icon} {c.label}</option>)}
                    </Select>
                  </div>
                  <div className="col-span-5">
                    <div className="text-xs text-slate-500 mb-1">Deskripsi</div>
                    <Input value={e.description} placeholder="cth: Transportasi tim ke lokasi..." onChange={(ev) => updateExpense(i, { description: ev.target.value })} />
                  </div>
                  <div className="col-span-2">
                    <div className="text-xs text-slate-500 mb-1">Jumlah (Rp)</div>
                    <Input type="number" value={e.amount} min={0} onChange={(ev) => updateExpense(i, { amount: +ev.target.value })} />
                  </div>
                  <div className="col-span-2 text-right flex gap-1 items-end">
                    <Button size="sm" variant="ghost" onClick={() => removeExpense(i)} className="text-rose-600">Hapus</Button>
                  </div>
                </div>
                <div className="grid grid-cols-12 gap-2 mt-2">
                  <div className="col-span-4">
                    <div className="text-xs text-slate-500 mb-1">Tanggal</div>
                    <Input type="date" value={e.date} onChange={(ev) => updateExpense(i, { date: ev.target.value })} />
                  </div>
                  <div className="col-span-8">
                    <div className="text-xs text-slate-500 mb-1">Penanggung Jawab (opsional)</div>
                    <Select value={e.employeeId ?? ""} onChange={(ev) => updateExpense(i, { employeeId: ev.target.value || undefined })}>
                      <option value="">— Tidak ada —</option>
                      {db.employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
                    </Select>
                  </div>
                </div>
              </div>
            ))}

            {form.expenses.length > 0 && (
              <div className="mt-2 p-3 bg-amber-50 rounded-lg">
                <div className="space-y-1.5">
                  {EXPENSE_CATEGORIES.filter((c) => form.expenses.some((e) => e.category === c.value)).map((c) => {
                    const catTotal = form.expenses.filter((e) => e.category === c.value).reduce((s, e) => s + e.amount, 0);
                    return (
                      <div key={c.value} className="flex items-center justify-between text-sm">
                        <span className={`inline-flex items-center gap-1 ${c.color} px-2 py-0.5 rounded-full text-xs`}>{c.icon} {c.label}</span>
                        <span className="font-medium text-slate-700">{fmtIDR(catTotal)}</span>
                      </div>
                    );
                  })}
                  <div className="flex items-center justify-between border-t border-amber-200 pt-1.5 mt-1.5">
                    <span className="text-sm text-amber-800 font-medium">Total Biaya Manual:</span>
                    <span className="font-bold text-amber-900">{fmtIDR(formExpenseTotal)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Cost Summary Bar */}
        <div className="mt-4 p-4 bg-gradient-to-r from-slate-50 to-slate-100 rounded-xl border border-slate-200">
          <div className="text-xs font-semibold text-slate-500 uppercase mb-2">Ringkasan Biaya Proyek</div>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="text-center">
              <div className="text-xs text-slate-500">Nilai Kontrak</div>
              <div className="font-bold text-slate-900">{fmtIDR(form.value)}</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-slate-500">Biaya Freelance</div>
              <div className="font-bold text-indigo-700">{fmtIDR(formFreelanceCost)}</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-slate-500">Biaya Manual</div>
              <div className="font-bold text-amber-700">{fmtIDR(formExpenseTotal)}</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-slate-500">Total Biaya</div>
              <div className="font-bold text-slate-900">{fmtIDR(formTotalCost)}</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-slate-500">Margin</div>
              <div className={`font-bold ${formMargin >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                {fmtIDR(formMargin)}
                <div className="text-xs font-normal">{formMarginPct.toFixed(1)}%</div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
          <Button onClick={save}>Simpan Proyek</Button>
        </div>
      </Modal>

      {/* Project Detail Modal */}
      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.name ?? ""} size="xl">
        {detail && (() => {
          const client = db.clients.find((c) => c.id === detail.clientId);
          const fc = freelanceCostFor(detail.id, db);
          const me = projectManualExpense(detail.id, db);
          const tc = fc + me;
          const margin = detail.value - tc;
          const eMargin = detail.value - detail.estimatedCost;
          const rev = projectRevenue(detail.id, db);
          const paid = projectPaid(detail.id, db);

          // group expenses by category
          const expenseByCat = EXPENSE_CATEGORIES.map((c) => ({
            ...c,
            total: (detail.expenses ?? []).filter((e) => e.category === c.value).reduce((s, e) => s + e.amount, 0),
            items: (detail.expenses ?? []).filter((e) => e.category === c.value),
          })).filter((c) => c.total > 0);

          return (
            <div className="space-y-4">
              {/* Header info */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                <div className="p-3 bg-slate-50 rounded-lg"><div className="text-xs text-slate-500">Kode</div><div className="font-mono font-medium">{detail.code}</div></div>
                <div className="p-3 bg-slate-50 rounded-lg"><div className="text-xs text-slate-500">Klien</div><div className="font-medium">{client?.name}</div></div>
                <div className="p-3 bg-slate-50 rounded-lg"><div className="text-xs text-slate-500">Periode</div><div className="font-medium text-xs">{fmtDate(detail.startDate)} → {fmtDate(detail.endDate)}</div></div>
                <div className="p-3 bg-slate-50 rounded-lg"><div className="text-xs text-slate-500">Status</div><Badge tone={STATUS_TONE[detail.status]}>{STATUS_LABEL[detail.status]}</Badge></div>
              </div>
              {detail.description && <div className="text-sm text-slate-700 bg-slate-50 p-3 rounded-lg">{detail.description}</div>}

              {/* KPI cards */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="p-3 bg-indigo-50 rounded-lg text-center border border-indigo-100">
                  <div className="text-xs text-indigo-600 font-medium">Nilai Kontrak</div>
                  <div className="font-bold text-indigo-800 text-sm mt-1">{fmtIDR(detail.value)}</div>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg text-center">
                  <div className="text-xs text-slate-500">Estimasi Biaya</div>
                  <div className="font-bold text-slate-700 text-sm mt-1">{fmtIDR(detail.estimatedCost)}</div>
                </div>
                <div className="p-3 bg-amber-50 rounded-lg text-center border border-amber-100">
                  <div className="text-xs text-amber-600">Biaya Freelance</div>
                  <div className="font-bold text-amber-800 text-sm mt-1">{fmtIDR(fc)}</div>
                </div>
                <div className="p-3 bg-orange-50 rounded-lg text-center border border-orange-100">
                  <div className="text-xs text-orange-600">Biaya Manual</div>
                  <div className="font-bold text-orange-800 text-sm mt-1">{fmtIDR(me)}</div>
                </div>
                <div className="p-3 rounded-lg text-center border-2 border-slate-200">
                  <div className="text-xs text-slate-500">Estimasi Margin</div>
                  <div className="font-bold text-slate-700 text-sm mt-1">{fmtIDR(eMargin)}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3 bg-emerald-50 rounded-lg text-center border border-emerald-200">
                  <div className="text-xs text-emerald-600 font-medium">Total Biaya</div>
                  <div className="font-bold text-emerald-800 text-lg mt-1">{fmtIDR(tc)}</div>
                </div>
                <div className="p-3 bg-emerald-50 rounded-lg text-center border border-emerald-200">
                  <div className="text-xs text-emerald-600 font-medium">Margin Aktual</div>
                  <div className={`font-bold text-lg mt-1 ${margin >= 0 ? "text-emerald-800" : "text-rose-700"}`}>{fmtIDR(margin)}</div>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg text-center">
                  <div className="text-xs text-slate-500">Total Invoice</div>
                  <div className="font-bold text-slate-700 text-sm mt-1">{fmtIDR(rev)}</div>
                </div>
                <div className="p-3 bg-emerald-50 rounded-lg text-center border border-emerald-200">
                  <div className="text-xs text-emerald-600">Sudah Dibayar</div>
                  <div className="font-bold text-emerald-800 text-sm mt-1">{fmtIDR(paid)}</div>
                </div>
              </div>

              {/* Freelance assignments + payroll status */}
              {detail.assignments.length > 0 && (
                <div>
                  <h4 className="font-semibold text-sm mb-2">👤 Biaya Freelance ({fmtIDR(fc)}) — <span className="font-normal text-slate-500">dibayar via Payroll</span></h4>
                  <Table headers={["Freelance", "Posisi", "Rate", "Qty", "Subtotal", "Status Bayar"]}>
                    {detail.assignments.map((a, i) => {
                      const e = db.employees.find((x) => x.id === a.employeeId);
                      const total = (e?.rate ?? 0) * a.qty;
                      const paidFL = db.cash.filter((t) => t.category === "gaji_freelance" && t.employeeId === a.employeeId && t.projectId === detail.id).reduce((s, t) => s + t.amount, 0);
                      const sisaFL = total - paidFL;
                      return (
                        <tr key={i}>
                          <td className="px-4 py-2 font-medium">{e?.name}</td>
                          <td className="px-4 py-2 text-slate-600">{e?.position}</td>
                          <td className="px-4 py-2">{fmtIDR(e?.rate ?? 0)}</td>
                          <td className="px-4 py-2">{a.qty}</td>
                          <td className="px-4 py-2 font-medium">{fmtIDR(total)}</td>
                          <td className="px-4 py-2 text-xs">
                            {sisaFL <= 0 ? <Badge tone="green">Lunas</Badge> :
                             paidFL > 0 ? <span className="text-amber-700"><Badge tone="amber">Sebagian</Badge> sisa {fmtIDR(sisaFL)}</span> :
                             <Badge tone="red">Belum Dibayar</Badge>}
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="border-t border-slate-200 bg-slate-50">
                      <td colSpan={4} className="px-4 py-2 font-semibold text-slate-700">Total Freelance</td>
                      <td className="px-4 py-2 font-bold text-indigo-700">{fmtIDR(fc)}</td>
                      <td className="px-4 py-2 text-xs text-slate-500">
                        {(() => { const totalPaid = db.cash.filter((t) => t.category === "gaji_freelance" && t.projectId === detail.id).reduce((s, t) => s + t.amount, 0); return totalPaid >= fc ? "✅ Semua lunas" : `Terbayar: ${fmtIDR(totalPaid)}`; })()}
                      </td>
                    </tr>
                  </Table>
                  <div className="mt-2 p-2.5 bg-purple-50 border border-purple-100 rounded-lg text-xs text-purple-800">
                    💼 Pembayaran dilakukan melalui <b>Payroll → Freelance per Proyek</b>. Ketika finance sudah transfer, klik "Bayar" di sana untuk mencatat ke kas.
                  </div>
                </div>
              )}

              {/* Manual expenses */}
              {expenseByCat.length > 0 && (
                <div>
                  <h4 className="font-semibold text-sm mb-2">📋 Biaya Manual ({fmtIDR(me)})</h4>

                  {/* Category summary */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 mb-3">
                    {expenseByCat.map((c) => (
                      <div key={c.value} className={`flex items-center justify-between p-2 rounded-lg ${c.color.split(" ")[0]} border`}>
                        <div className="flex items-center gap-1.5 text-xs">
                          <span>{c.icon}</span>
                          <span className="font-medium">{c.label}</span>
                        </div>
                        <div className="text-xs font-bold">{fmtIDR(c.total)}</div>
                      </div>
                    ))}
                  </div>

                  {/* Expense detail table */}
                  <Table headers={["Kategori", "Deskripsi", "Tanggal", "Penanggung Jawab", "Jumlah"]}>
                    {(detail.expenses ?? []).sort((a, b) => a.date.localeCompare(b.date)).map((e, i) => {
                      const emp = e.employeeId ? db.employees.find((x) => x.id === e.employeeId) : null;
                      return (
                        <tr key={i}>
                          <td className="px-4 py-2">
                            <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${catColor(e.category)}`}>
                              {catIcon(e.category)} {catLabel(e.category)}
                            </span>
                          </td>
                          <td className="px-4 py-2 text-sm">{e.description}</td>
                          <td className="px-4 py-2 text-xs text-slate-500">{fmtDate(e.date)}</td>
                          <td className="px-4 py-2 text-xs text-slate-600">{emp?.name ?? "—"}</td>
                          <td className="px-4 py-2 font-medium text-right">{fmtIDR(e.amount)}</td>
                        </tr>
                      );
                    })}
                    <tr className="border-t border-slate-200 bg-amber-50">
                      <td colSpan={4} className="px-4 py-2 font-semibold text-amber-800">Total Biaya Manual</td>
                      <td className="px-4 py-2 font-bold text-amber-900 text-right">{fmtIDR(me)}</td>
                    </tr>
                  </Table>
                </div>
              )}

              {/* Quick add expense (in detail) */}
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-4 text-center">
                <div className="text-sm text-slate-500 mb-2">Ingin menambahkan biaya manual?</div>
                <Button size="sm" variant="secondary" onClick={() => { setDetail(null); openEdit(detail); setTab("expense"); }}>
                  + Tambah Biaya Manual
                </Button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Sync / Input Kas Modal */}
      <Modal open={!!syncOpen} onClose={() => setSyncOpen(null)} title="Input ke Kas — Biaya Operasional Proyek" size="lg">
        {syncOpen && (() => {
          const fc = freelanceCostFor(syncOpen.id, db);
          const me = projectManualExpense(syncOpen.id, db);
          const totalCostAll = fc + me;
          const margin = syncOpen.value - totalCostAll;
          const existingTx = db.cash.filter((t) => t.projectId === syncOpen.id);
          const flPaid = db.cash.filter((t) => t.projectId === syncOpen.id && t.category === "gaji_freelance").reduce((s, t) => s + t.amount, 0);
          const flSisa = fc - flPaid;

          return (
            <div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 mb-4">
                <div className="font-bold text-lg text-slate-800">{syncOpen.name}</div>
                <div className="text-xs font-mono text-slate-500">{syncOpen.code}</div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 mt-3 pt-3 border-t border-slate-200 text-center">
                  <div className="bg-white p-2 rounded border">
                    <div className="text-[10px] text-slate-500">Nilai Kontrak</div>
                    <div className="font-semibold text-xs text-indigo-700">{fmtIDR(syncOpen.value)}</div>
                  </div>
                  <div className="bg-white p-2 rounded border">
                    <div className="text-[10px] text-slate-500">Biaya Manual</div>
                    <div className="font-semibold text-xs text-amber-700">{fmtIDR(me)}</div>
                  </div>
                  <div className="bg-white p-2 rounded border">
                    <div className="text-[10px] text-slate-500">Biaya Freelance</div>
                    <div className="font-semibold text-xs text-purple-700">{fmtIDR(fc)}</div>
                    <div className="text-[9px] text-purple-500">via Payroll</div>
                  </div>
                  <div className="bg-white p-2 rounded border">
                    <div className="text-[10px] text-slate-500">Margin</div>
                    <div className={`font-semibold text-xs ${margin >= 0 ? "text-emerald-700" : "text-rose-700"}`}>{fmtIDR(margin)}</div>
                  </div>
                </div>
              </div>

              {/* Freelance Payroll Status */}
              {fc > 0 && (
                <div className="mb-4 p-3 bg-purple-50 border border-purple-100 rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm">💼</span>
                    <span className="text-xs font-semibold text-purple-900">Status Pembayaran Freelance (via Payroll)</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs mt-1.5">
                    <div className="bg-white p-1.5 rounded text-center"><span className="text-slate-500">Total</span><div className="font-bold text-purple-700">{fmtIDR(fc)}</div></div>
                    <div className="bg-white p-1.5 rounded text-center"><span className="text-slate-500">Dibayar</span><div className="font-bold text-emerald-700">{fmtIDR(flPaid)}</div></div>
                    <div className="bg-white p-1.5 rounded text-center"><span className="text-slate-500">Sisa</span><div className={`font-bold ${flSisa > 0 ? "text-amber-700" : "text-emerald-700"}`}>{fmtIDR(flSisa)}</div></div>
                  </div>
                  <div className="text-[10px] text-purple-700 mt-2">
                    ℹ️ Pembayaran freelance tidak dicatat dari sini. Gunakan menu <b>Payroll → Freelance per Proyek</b> untuk memproses pembayaran ke rekening freelancer.
                  </div>
                </div>
              )}

              {existingTx.length > 0 && (
                <div className="mb-4 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-xs font-semibold text-slate-700 mb-1.5">📋 Riwayat transaksi kas proyek ini ({existingTx.length})</div>
                  <div className="max-h-20 overflow-y-auto space-y-1 pr-1">
                    {existingTx.map((tx) => (
                      <div key={tx.id} className="flex justify-between text-[11px] bg-white p-1.5 rounded border">
                        <span className="text-slate-600 truncate max-w-[200px]">{tx.description}</span>
                        <span className="font-mono text-slate-400">{fmtDate(tx.date)}</span>
                        <span className={`font-semibold ${tx.type === "masuk" ? "text-emerald-700" : "text-rose-700"}`}>
                          {tx.type === "masuk" ? "+" : "−"} {fmtIDR(tx.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <Field label="Tanggal Pencatatan">
                  <Input type="date" value={syncDate} onChange={(e) => setSyncDate(e.target.value)} />
                </Field>

                {/* Option 1: Pemasukan */}
                <div className="border border-slate-200 rounded-lg p-3 bg-white">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input type="checkbox" checked={syncIncomeChecked} onChange={(e) => setSyncIncomeChecked(e.target.checked)} className="mt-1" />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm text-slate-900">💰 Catat Pemasukan Proyek ke Kas Masuk</div>
                      {syncIncomeChecked && (
                        <div className="mt-2 pt-2 border-t border-slate-100 space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <label className={`p-2 rounded-lg border text-xs flex flex-col cursor-pointer ${syncIncomeOption === "margin" ? "border-indigo-500 bg-indigo-50/50" : "border-slate-200 bg-slate-50"}`}>
                              <div className="flex items-center gap-1.5 font-medium">
                                <input type="radio" name="incomeOpt" checked={syncIncomeOption === "margin"} onChange={() => setSyncIncomeOption("margin")} />
                                Margin Bersih
                              </div>
                              <div className="font-bold text-indigo-700 mt-1 pl-4">{fmtIDR(margin)}</div>
                            </label>
                            <label className={`p-2 rounded-lg border text-xs flex flex-col cursor-pointer ${syncIncomeOption === "value" ? "border-indigo-500 bg-indigo-50/50" : "border-slate-200 bg-slate-50"}`}>
                              <div className="flex items-center gap-1.5 font-medium">
                                <input type="radio" name="incomeOpt" checked={syncIncomeOption === "value"} onChange={() => setSyncIncomeOption("value")} />
                                Nilai Kontrak Penuh
                              </div>
                              <div className="font-bold text-indigo-700 mt-1 pl-4">{fmtIDR(syncOpen.value)}</div>
                            </label>
                          </div>
                        </div>
                      )}
                    </div>
                  </label>
                </div>

                {/* Option 2: Pengeluaran operasional (non-freelance) */}
                <div className="border border-slate-200 rounded-lg p-3 bg-white">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input type="checkbox" checked={syncExpenseChecked} onChange={(e) => setSyncExpenseChecked(e.target.checked)} className="mt-1" disabled={me <= 0} />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm text-slate-900">📋 Catat Biaya Operasional (Non-Freelance) ke Kas Keluar</div>
                      <div className="text-xs text-slate-500 mt-0.5">Hanya biaya manual (transport, makan, sewa, dll.) yang masuk ke kas dari sini</div>
                      {syncExpenseChecked && me > 0 && (
                        <div className="mt-2 pt-2 border-t border-slate-100">
                          <div className="flex items-center justify-between text-xs bg-amber-50 border border-amber-100 p-2 rounded">
                            <span className="font-medium text-amber-900">Total Biaya Manual:</span>
                            <span className="font-bold text-amber-900">{fmtIDR(me)}</span>
                          </div>
                        </div>
                      )}
                      {me <= 0 && (
                        <div className="text-xs text-slate-400 mt-1">Tidak ada biaya manual pada proyek ini.</div>
                      )}
                    </div>
                  </label>
                </div>

                {/* Divider info */}
                <div className="p-3 bg-sky-50 border border-sky-100 rounded-lg text-xs text-sky-900">
                  <div className="font-semibold mb-1">ℹ️ Alur pembayaran freelance:</div>
                  <div className="text-sky-800 leading-relaxed">
                    Biaya freelance <b>tidak diinput ke kas dari sini</b> untuk menghindari pencatatan ganda.
                    Freelance yang ditugaskan di proyek ini otomatis muncul di <b>Payroll → tab Freelance per Proyek</b>.
                    Finance akan klik "Bayar" di sana setelah transfer, dan pengeluaran otomatis tercatat di kas sebagai <b>"gaji_freelance"</b>.
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 mt-5">
                <Button variant="secondary" onClick={() => setSyncOpen(null)}>Batal</Button>
                <Button variant="success" onClick={processSyncCash} disabled={!syncIncomeChecked && !syncExpenseChecked}>Proses Input ke Kas</Button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
