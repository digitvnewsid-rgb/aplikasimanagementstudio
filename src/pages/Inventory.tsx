import { useState } from "react";
import { setDB, useDB, uid } from "../store";
import type { InventoryItem } from "../types";
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Table, fmtIDR } from "../components/ui";

const condTone = { baik: "green", rusak_ringan: "amber", rusak_berat: "red", hilang: "red" } as const;
const condLabel = { baik: "Baik", rusak_ringan: "Rusak Ringan", rusak_berat: "Rusak Berat", hilang: "Hilang" } as const;

const empty = (): Omit<InventoryItem, "id"> => ({
  code: "ITM-" + String(Math.floor(Math.random() * 999) + 1).padStart(3, "0"),
  name: "", category: "Kamera", qty: 1, available: 1, unitValue: 0, condition: "baik",
});

export function InventoryPage() {
  const db = useDB();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [form, setForm] = useState<Omit<InventoryItem, "id">>(empty());
  const [q, setQ] = useState("");

  const openNew = () => { setEditing(null); setForm(empty()); setOpen(true); };
  const openEdit = (i: InventoryItem) => { setEditing(i); setForm({ ...i }); setOpen(true); };
  const save = () => {
    if (!form.name) return alert("Nama wajib");
    setDB((d) => {
      if (editing) {
        const idx = d.inventory.findIndex((x) => x.id === editing.id);
        const diff = form.qty - editing.qty;
        d.inventory[idx] = { ...d.inventory[idx], ...form, available: editing.available + diff };
      } else {
        d.inventory.unshift({ id: uid("inv"), ...form, available: form.qty });
      }
    });
    setOpen(false);
  };
  const del = (i: InventoryItem) => {
    if (db.checkouts.some((c) => c.lines.some((l) => l.itemId === i.id))) return alert("Item terkait checkout, tidak bisa dihapus.");
    if (!confirm(`Hapus ${i.name}?`)) return;
    setDB((d) => { d.inventory = d.inventory.filter((x) => x.id !== i.id); });
  };

  const filtered = db.inventory.filter((i) =>
    [i.name, i.code, i.category].join(" ").toLowerCase().includes(q.toLowerCase())
  );
  const totalValue = db.inventory.reduce((s, i) => s + i.unitValue * i.qty, 0);

  return (
    <div>
      <PageHeader title="Master Inventaris" subtitle="Peralatan studio milik perusahaan" action={
        <Button onClick={openNew}>+ Item Baru</Button>
      } />

      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="bg-white p-4 rounded-xl border"><div className="text-xs text-slate-500">Total Item</div><div className="text-xl font-semibold">{db.inventory.length}</div></div>
        <div className="bg-white p-4 rounded-xl border"><div className="text-xs text-slate-500">Total Unit</div><div className="text-xl font-semibold">{db.inventory.reduce((s, i) => s + i.qty, 0)}</div></div>
        <div className="bg-white p-4 rounded-xl border"><div className="text-xs text-slate-500">Nilai Aset</div><div className="text-xl font-semibold">{fmtIDR(totalValue)}</div></div>
      </div>

      <Card>
        <div className="p-3 border-b border-slate-200">
          <Input placeholder="Cari nama, kode, kategori…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm" />
        </div>
        {filtered.length === 0 ? <EmptyState icon="📦" title="Belum ada item" /> : (
          <Table headers={["Kode", "Nama Item", "Kategori", "Total", "Tersedia", "Nilai/unit", "Kondisi", ""]}>
            {filtered.map((i) => (
              <tr key={i.id} className="hover:bg-slate-50">
                <td className="px-4 py-2.5 font-mono text-xs">{i.code}</td>
                <td className="px-4 py-2.5 font-medium">{i.name}</td>
                <td className="px-4 py-2.5 text-slate-600">{i.category}</td>
                <td className="px-4 py-2.5">{i.qty}</td>
                <td className="px-4 py-2.5">
                  <span className={i.available === 0 ? "text-rose-600 font-medium" : "text-emerald-700 font-medium"}>{i.available}</span>
                  <span className="text-xs text-slate-500"> / {i.qty}</span>
                </td>
                <td className="px-4 py-2.5">{fmtIDR(i.unitValue)}</td>
                <td className="px-4 py-2.5"><Badge tone={condTone[i.condition]}>{condLabel[i.condition]}</Badge></td>
                <td className="px-4 py-2.5 text-right">
                  <Button size="sm" variant="ghost" onClick={() => openEdit(i)}>Edit</Button>
                  <Button size="sm" variant="ghost" onClick={() => del(i)} className="text-rose-600">Hapus</Button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit Item" : "Item Baru"}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kode Item"><Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field>
          <Field label="Kategori">
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {["Kamera", "Lensa", "Audio", "Tripod", "Lighting", "Drone", "Stabilizer", "Aksesoris", "Lainnya"].map((c) => <option key={c}>{c}</option>)}
            </Select>
          </Field>
          <div className="col-span-2"><Field label="Nama Item"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field></div>
          <Field label="Jumlah Unit"><Input type="number" value={form.qty} onChange={(e) => setForm({ ...form, qty: +e.target.value })} /></Field>
          <Field label="Nilai per Unit (Rp)"><Input type="number" value={form.unitValue} onChange={(e) => setForm({ ...form, unitValue: +e.target.value })} /></Field>
          <div className="col-span-2"><Field label="Kondisi">
            <Select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value as InventoryItem["condition"] })}>
              {Object.entries(condLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field></div>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
          <Button onClick={save}>Simpan</Button>
        </div>
      </Modal>
    </div>
  );
}
