import { useState } from "react";
import { setDB, useDB, uid } from "../store";
import type { Employee } from "../types";
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Table, fmtIDR } from "../components/ui";

const empty: Omit<Employee, "id"> = { name: "", type: "freelance", position: "", rate: 0, rateUnit: "per_hari", phone: "", active: true };

export function EmployeesPage() {
  const db = useDB();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState<Omit<Employee, "id">>(empty);
  const [filter, setFilter] = useState<"all" | "freelance" | "monthly">("all");

  const openNew = () => { setEditing(null); setForm(empty); setOpen(true); };
  const openEdit = (e: Employee) => { setEditing(e); setForm({ name: e.name, type: e.type, position: e.position, rate: e.rate, rateUnit: e.rateUnit, phone: e.phone, active: e.active }); setOpen(true); };
  const save = () => {
    if (!form.name) return alert("Nama wajib diisi");
    setDB((d) => {
      if (editing) {
        const i = d.employees.findIndex((x) => x.id === editing.id);
        d.employees[i] = { ...d.employees[i], ...form };
      } else {
        d.employees.unshift({ id: uid("e"), ...form });
      }
    });
    setOpen(false);
  };
  const del = (e: Employee) => {
    if (db.projects.some((p) => p.assignments.some((a) => a.employeeId === e.id))) return alert("Karyawan terkait proyek, tidak bisa dihapus.");
    if (!confirm(`Hapus ${e.name}?`)) return;
    setDB((d) => { d.employees = d.employees.filter((x) => x.id !== e.id); });
  };

  const filtered = db.employees.filter((e) => filter === "all" || e.type === filter);

  return (
    <div>
      <PageHeader title="Master Karyawan" subtitle="Karyawan tetap (bulanan) dan freelance" action={
        <Button onClick={openNew}>+ Karyawan Baru</Button>
      } />

      <Card>
        <div className="p-3 border-b border-slate-200 flex gap-2 flex-wrap">
          {(["all", "freelance", "monthly"] as const).map((t) => (
            <button key={t} onClick={() => setFilter(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg ${filter === t ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"}`}>
              {t === "all" ? "Semua" : t === "freelance" ? "Freelance" : "Bulanan"}
            </button>
          ))}
        </div>
        {filtered.length === 0 ? <EmptyState icon="👥" title="Belum ada karyawan" /> : (
          <Table headers={["Nama", "Posisi", "Tipe", "Rate", "Telepon", "Status", ""]}>
            {filtered.map((e) => (
              <tr key={e.id} className="hover:bg-slate-50">
                <td className="px-4 py-2.5 font-medium">{e.name}</td>
                <td className="px-4 py-2.5 text-slate-700">{e.position}</td>
                <td className="px-4 py-2.5">
                  <Badge tone={e.type === "monthly" ? "blue" : "purple"}>{e.type === "monthly" ? "Bulanan" : "Freelance"}</Badge>
                </td>
                <td className="px-4 py-2.5">{fmtIDR(e.rate)} <span className="text-xs text-slate-500">/ {e.rateUnit.replace("per_", "")}</span></td>
                <td className="px-4 py-2.5 text-slate-700">{e.phone}</td>
                <td className="px-4 py-2.5">{e.active ? <Badge tone="green">Aktif</Badge> : <Badge tone="slate">Non-aktif</Badge>}</td>
                <td className="px-4 py-2.5 text-right">
                  <Button size="sm" variant="ghost" onClick={() => openEdit(e)}>Edit</Button>
                  <Button size="sm" variant="ghost" onClick={() => del(e)} className="text-rose-600">Hapus</Button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit Karyawan" : "Karyawan Baru"}>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><Field label="Nama Lengkap"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field></div>
          <Field label="Posisi / Jabatan"><Input value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} /></Field>
          <Field label="Telepon"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Tipe Karyawan">
            <Select value={form.type} onChange={(e) => {
              const type = e.target.value as "freelance" | "monthly";
              setForm({ ...form, type, rateUnit: type === "monthly" ? "per_bulan" : "per_hari" });
            }}>
              <option value="monthly">Karyawan Bulanan</option>
              <option value="freelance">Freelance</option>
            </Select>
          </Field>
          <Field label="Satuan Rate">
            <Select value={form.rateUnit} onChange={(e) => setForm({ ...form, rateUnit: e.target.value as Employee["rateUnit"] })}>
              {form.type === "monthly" ? <option value="per_bulan">Per Bulan</option> : <>
                <option value="per_hari">Per Hari</option>
                <option value="per_proyek">Per Proyek</option>
              </>}
            </Select>
          </Field>
          <div className="col-span-2"><Field label="Rate (Rp)" hint={form.type === "monthly" ? "Gaji bulanan tetap, dibayar dari kas umum" : "Dibebankan ke biaya proyek"}>
            <Input type="number" value={form.rate} onChange={(e) => setForm({ ...form, rate: +e.target.value })} />
          </Field></div>
          <div className="col-span-2">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
              Aktif
            </label>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
          <Button onClick={save}>Simpan</Button>
        </div>
      </Modal>
    </div>
  );
}
