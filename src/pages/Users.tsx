import { useMemo, useState } from "react";
import { setDB, useDB, uid } from "../store";
import type { Role, User } from "../types";
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Table, fmtDate } from "../components/ui";
import { ROLE_ACCESS, ROLE_LABELS, ROLE_THEME } from "../components/Layout";

const empty = (): Omit<User, "id" | "createdAt" | "lastLogin"> => ({
  email: "",
  password: "default123",
  name: "",
  role: "inventory_staff",
  active: true,
  phone: "",
});

const ROLE_BADGE: Record<Role, "purple" | "indigo" | "green" | "amber" | "blue"> = {
  super_admin: "purple",
  admin: "indigo",
  project_manager: "green",
  finance: "amber",
  inventory_staff: "blue",
};

const MODULES = [
  { key: "dashboard", label: "Dashboard" },
  { key: "clients", label: "Klien (CRM)" },
  { key: "employees", label: "Karyawan" },
  { key: "projects", label: "Proyek" },
  { key: "invoices", label: "Invoice" },
  { key: "cash", label: "Kas & Transaksi" },
  { key: "payroll", label: "Payroll" },
  { key: "inventory", label: "Inventaris" },
  { key: "checkout", label: "Checkout Alat" },
  { key: "returns", label: "Pengembalian" },
  { key: "reports", label: "Laporan" },
  { key: "users", label: "Manajemen User" },
] as const;

export function UsersPage() {
  const db = useDB();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [detail, setDetail] = useState<User | null>(null);
  const [form, setForm] = useState<Omit<User, "id" | "createdAt" | "lastLogin">>(empty());

  const accessPreview = useMemo(() => detail ? ROLE_ACCESS[detail.role] ?? [] : [], [detail]);

  const openNew = () => { setEditing(null); setForm(empty()); setOpen(true); };
  const openEdit = (user: User) => {
    setEditing(user);
    setForm({
      email: user.email,
      password: user.password,
      name: user.name,
      role: user.role,
      active: user.active,
      phone: user.phone ?? "",
    });
    setOpen(true);
  };

  const save = () => {
    if (!form.name || !form.email) return alert("Nama dan email wajib diisi.");
    if (db.users.some((u) => u.email === form.email && u.id !== editing?.id)) {
      return alert("Email sudah digunakan.");
    }
    setDB((d) => {
      if (editing) {
        const index = d.users.findIndex((u) => u.id === editing.id);
        d.users[index] = { ...d.users[index], ...form };
      } else {
        d.users.unshift({ id: uid("u"), createdAt: new Date().toISOString().slice(0, 10), ...form });
      }
    });
    setOpen(false);
  };

  const remove = (user: User) => {
    const superAdmins = db.users.filter((u) => u.role === "super_admin");
    if (user.role === "super_admin" && superAdmins.length <= 1) {
      return alert("Minimal harus ada satu Super Admin aktif.");
    }
    if (!confirm(`Hapus pengguna ${user.name}?`)) return;
    setDB((d) => { d.users = d.users.filter((u) => u.id !== user.id); });
  };

  return (
    <div>
      <PageHeader
        title="Manajemen Pengguna & Akses"
        subtitle="Super Admin mengelola akun login perusahaan, session, dan role-based access"
        action={<Button onClick={openNew}>+ Pengguna Baru</Button>}
      />

      <Card>
        {db.users.length === 0 ? <EmptyState icon="🔐" title="Belum ada pengguna" /> : (
          <Table headers={["Nama", "Email", "Role", "Telepon", "Status", "Terakhir Login", ""]}>
            {db.users.map((user) => (
              <tr key={user.id} className="hover:bg-slate-50">
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full ${ROLE_THEME[user.role].bg} ${ROLE_THEME[user.role].color} grid place-items-center font-semibold text-sm`}>
                      {user.name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-medium text-slate-800">{user.name}</div>
                      <div className="text-xs text-slate-500">ID: {user.id}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-2.5 text-slate-700">{user.email}</td>
                <td className="px-4 py-2.5"><Badge tone={ROLE_BADGE[user.role]}>{ROLE_LABELS[user.role]}</Badge></td>
                <td className="px-4 py-2.5 text-slate-700">{user.phone || "-"}</td>
                <td className="px-4 py-2.5">{user.active ? <Badge tone="green">Aktif</Badge> : <Badge tone="red">Non-aktif</Badge>}</td>
                <td className="px-4 py-2.5 text-slate-500 text-xs">{user.lastLogin ? fmtDate(user.lastLogin) : "Belum pernah"}</td>
                <td className="px-4 py-2.5 text-right whitespace-nowrap">
                  <Button size="sm" variant="ghost" onClick={() => setDetail(user)}>Detail</Button>
                  <Button size="sm" variant="ghost" onClick={() => openEdit(user)}>Edit</Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(user)} className="text-rose-600">Hapus</Button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit Pengguna" : "Pengguna Baru"}>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><Field label="Nama Lengkap"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field></div>
          <div className="col-span-2"><Field label="Email Login"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field></div>
          <Field label="Password"><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
          <Field label="Role">
            <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
              {(Object.entries(ROLE_LABELS) as [Role, string][]).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </Select>
          </Field>
          <Field label="Telepon"><Input value={form.phone ?? ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
              Akun aktif
            </label>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
          <Button onClick={save}>Simpan</Button>
        </div>
      </Modal>

      <Modal open={!!detail} onClose={() => setDetail(null)} title="Detail Pengguna" size="lg">
        {detail && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className={`w-14 h-14 rounded-full ${ROLE_THEME[detail.role].bg} ${ROLE_THEME[detail.role].color} grid place-items-center text-xl font-bold`}>
                {detail.name.charAt(0)}
              </div>
              <div>
                <div className="font-semibold text-lg">{detail.name}</div>
                <div className="text-sm text-slate-500">{detail.email}</div>
                <div className="mt-1"><Badge tone={ROLE_BADGE[detail.role]}>{ROLE_LABELS[detail.role]}</Badge></div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm bg-slate-50 p-4 rounded-lg">
              <div><span className="text-slate-500">ID User</span><div className="font-mono text-xs mt-0.5">{detail.id}</div></div>
              <div><span className="text-slate-500">Status</span><div className="mt-0.5">{detail.active ? "Aktif" : "Non-aktif"}</div></div>
              <div><span className="text-slate-500">Telepon</span><div className="mt-0.5">{detail.phone || "-"}</div></div>
              <div><span className="text-slate-500">Role</span><div className="mt-0.5">{ROLE_LABELS[detail.role]}</div></div>
              <div><span className="text-slate-500">Tanggal dibuat</span><div className="mt-0.5">{fmtDate(detail.createdAt)}</div></div>
              <div><span className="text-slate-500">Last login</span><div className="mt-0.5">{detail.lastLogin ? fmtDate(detail.lastLogin) : "Belum pernah"}</div></div>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-2">Hak Akses Modul</h4>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {MODULES.map((module) => {
                  const allowed = accessPreview.includes(module.key);
                  return (
                    <div key={module.key} className="flex items-center gap-2 text-sm bg-white border border-slate-200 rounded-lg px-3 py-2">
                      <span>{allowed ? "✅" : "❌"}</span>
                      <span className="text-slate-700">{module.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
