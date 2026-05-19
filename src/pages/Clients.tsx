import { useState } from "react";
import { setDB, useDB, uid } from "../store";
import type { Client } from "../types";
import { Button, Card, Field, Input, Modal, PageHeader, Table, Textarea, fmtDate, EmptyState } from "../components/ui";

const empty: Omit<Client, "id" | "createdAt"> = { name: "", contact: "", email: "", phone: "", address: "" };

export function ClientsPage() {
  const db = useDB();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [form, setForm] = useState(empty);
  const [q, setQ] = useState("");

  const openNew = () => { setEditing(null); setForm(empty); setOpen(true); };
  const openEdit = (c: Client) => { setEditing(c); setForm({ name: c.name, contact: c.contact, email: c.email, phone: c.phone, address: c.address }); setOpen(true); };
  const save = () => {
    if (!form.name) return alert("Nama klien wajib diisi");
    setDB((d) => {
      if (editing) {
        const i = d.clients.findIndex((x) => x.id === editing.id);
        d.clients[i] = { ...d.clients[i], ...form };
      } else {
        d.clients.unshift({ id: uid("c"), createdAt: new Date().toISOString().slice(0, 10), ...form });
      }
    });
    setOpen(false);
  };
  const del = (c: Client) => {
    if (db.projects.some((p) => p.clientId === c.id)) return alert("Klien memiliki proyek, tidak bisa dihapus.");
    if (!confirm(`Hapus klien ${c.name}?`)) return;
    setDB((d) => { d.clients = d.clients.filter((x) => x.id !== c.id); });
  };

  const filtered = db.clients.filter((c) =>
    [c.name, c.contact, c.email, c.phone].join(" ").toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div>
      <PageHeader title="Master Klien" subtitle="CRM Lite — daftar pelanggan perusahaan" action={
        <Button onClick={openNew}>+ Klien Baru</Button>
      } />

      <Card>
        <div className="p-3 border-b border-slate-200">
          <Input placeholder="Cari nama klien, kontak, email…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm" />
        </div>
        {filtered.length === 0 ? <EmptyState icon="🤝" title="Belum ada klien" hint="Klik 'Klien Baru' untuk menambahkan." /> : (
          <Table headers={["Nama", "Kontak", "Email", "Telepon", "Proyek", "Tgl. Daftar", ""]}>
            {filtered.map((c) => {
              const projCount = db.projects.filter((p) => p.clientId === c.id).length;
              return (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5">
                    <div className="font-medium">{c.name}</div>
                    <div className="text-xs text-slate-500">{c.address}</div>
                  </td>
                  <td className="px-4 py-2.5 text-slate-700">{c.contact}</td>
                  <td className="px-4 py-2.5 text-slate-700">{c.email}</td>
                  <td className="px-4 py-2.5 text-slate-700">{c.phone}</td>
                  <td className="px-4 py-2.5">{projCount}</td>
                  <td className="px-4 py-2.5 text-slate-500">{fmtDate(c.createdAt)}</td>
                  <td className="px-4 py-2.5 text-right">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(c)}>Edit</Button>
                    <Button size="sm" variant="ghost" onClick={() => del(c)} className="text-rose-600">Hapus</Button>
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit Klien" : "Klien Baru"}>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><Field label="Nama Klien / Perusahaan"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field></div>
          <Field label="Nama Kontak"><Input value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /></Field>
          <Field label="Telepon"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <div className="col-span-2"><Field label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field></div>
          <div className="col-span-2"><Field label="Alamat"><Textarea rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field></div>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
          <Button onClick={save}>Simpan</Button>
        </div>
      </Modal>
    </div>
  );
}
