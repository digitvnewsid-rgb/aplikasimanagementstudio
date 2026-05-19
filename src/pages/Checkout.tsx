import { useMemo, useState } from "react";
import { setDB, useDB, uid } from "../store";
import type { CheckoutLine } from "../types";
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Table, Textarea, fmtDate, fmtIDR } from "../components/ui";

export function CheckoutPage() {
  const db = useDB();
  const [open, setOpen] = useState(false);
  const [projectId, setProjectId] = useState("");
  const [picId, setPicId] = useState("");
  const [expectedReturn, setExpectedReturn] = useState(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [cart, setCart] = useState<CheckoutLine[]>([]);
  const [q, setQ] = useState("");
  const [catFilter, setCatFilter] = useState("all");

  const reset = () => { setCart([]); setQ(""); setNotes(""); };
  const openNew = () => {
    if (db.projects.filter((p) => p.status === "berjalan" || p.status === "draft").length === 0) return alert("Tidak ada proyek aktif");
    reset();
    setProjectId(db.projects.find((p) => p.status === "berjalan")?.id ?? db.projects[0].id);
    setPicId(db.employees.find((e) => e.active)?.id ?? "");
    setOpen(true);
  };

  const addItem = (itemId: string) => {
    const item = db.inventory.find((i) => i.id === itemId);
    if (!item || item.available <= 0) return;
    setCart((c) => {
      const ex = c.find((l) => l.itemId === itemId);
      if (ex) {
        if (ex.qty + 1 > item.available) return c;
        return c.map((l) => l.itemId === itemId ? { ...l, qty: l.qty + 1 } : l);
      }
      return [...c, { itemId, qty: 1, returnedQty: 0, damagedQty: 0, lostQty: 0 }];
    });
  };
  const removeItem = (itemId: string) => setCart((c) => c.filter((l) => l.itemId !== itemId));
  const setQty = (itemId: string, qty: number) => setCart((c) => c.map((l) => l.itemId === itemId ? { ...l, qty: Math.max(1, qty) } : l));

  const submit = () => {
    if (!projectId || !picId) return alert("Proyek & PIC wajib");
    if (cart.length === 0) return alert("Pilih minimal satu item");
    setDB((d) => {
      const num = "CO/" + new Date().getFullYear() + "/" + String(new Date().getMonth() + 1).padStart(2, "0") + "/" + String(d.checkouts.length + 1).padStart(3, "0");
      d.checkouts.unshift({
        id: uid("co"), number: num, projectId, picEmployeeId: picId,
        checkoutDate: new Date().toISOString().slice(0, 10),
        expectedReturnDate: expectedReturn,
        lines: cart, status: "dipinjam", notes,
      });
      // reduce available
      cart.forEach((l) => {
        const item = d.inventory.find((i) => i.id === l.itemId)!;
        item.available = Math.max(0, item.available - l.qty);
      });
    });
    setOpen(false);
  };

  const cats = useMemo(() => Array.from(new Set(db.inventory.map((i) => i.category))), [db.inventory]);
  const items = db.inventory.filter((i) =>
    (catFilter === "all" || i.category === catFilter) &&
    [i.name, i.code].join(" ").toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div>
      <PageHeader title="Checkout Alat" subtitle="Sistem peminjaman alat seperti kasir — klik nama item untuk menambahkan" action={
        <Button onClick={openNew}>+ Checkout Baru</Button>
      } />

      <Card>
        <div className="px-5 py-3 border-b border-slate-200 font-semibold">Riwayat Checkout</div>
        {db.checkouts.length === 0 ? <EmptyState icon="🛒" title="Belum ada checkout" /> : (
          <Table headers={["No", "Proyek", "PIC", "Tgl Pinjam", "Target Kembali", "Item", "Status"]}>
            {db.checkouts.map((c) => {
              const p = db.projects.find((x) => x.id === c.projectId);
              const pic = db.employees.find((x) => x.id === c.picEmployeeId);
              const totalQty = c.lines.reduce((s, l) => s + l.qty, 0);
              const tone = c.status === "selesai" ? "green" : c.status === "telat" ? "red" : c.status === "sebagian_dikembalikan" ? "amber" : "indigo";
              const lbl = { selesai: "Selesai", telat: "Telat", sebagian_dikembalikan: "Sebagian Dikembalikan", dipinjam: "Dipinjam" }[c.status];
              return (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-mono text-xs">{c.number}</td>
                  <td className="px-4 py-2.5">{p?.name}</td>
                  <td className="px-4 py-2.5">{pic?.name}</td>
                  <td className="px-4 py-2.5 text-slate-700">{fmtDate(c.checkoutDate)}</td>
                  <td className="px-4 py-2.5 text-slate-700">{fmtDate(c.expectedReturnDate)}</td>
                  <td className="px-4 py-2.5">{c.lines.length} jenis / {totalQty} unit</td>
                  <td className="px-4 py-2.5"><Badge tone={tone}>{lbl}</Badge></td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Checkout Alat Baru" size="xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* LEFT: items grid */}
          <div className="lg:col-span-2">
            <div className="flex flex-wrap gap-2 mb-3">
              <Input placeholder="Cari item…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
              <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="w-auto">
                <option value="all">Semua Kategori</option>
                {cats.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[420px] overflow-y-auto pr-1">
              {items.map((i) => {
                const dis = i.available <= 0;
                return (
                  <button key={i.id} onClick={() => addItem(i.id)} disabled={dis}
                    className={`text-left p-3 rounded-lg border transition ${dis ? "opacity-40 cursor-not-allowed bg-slate-50" : "hover:border-indigo-500 hover:bg-indigo-50/40 bg-white"}`}>
                    <div className="text-xs text-slate-500 font-mono">{i.code}</div>
                    <div className="font-medium text-sm leading-tight">{i.name}</div>
                    <div className="text-xs text-slate-500 mt-1">{i.category}</div>
                    <div className="text-xs mt-1">
                      Tersedia: <span className={dis ? "text-rose-600 font-medium" : "text-emerald-700 font-medium"}>{i.available}/{i.qty}</span>
                    </div>
                  </button>
                );
              })}
              {items.length === 0 && <div className="col-span-3 text-center py-8 text-slate-400 text-sm">Tidak ada item</div>}
            </div>
          </div>

          {/* RIGHT: cart */}
          <div className="bg-slate-50 rounded-xl p-4 space-y-3">
            <h4 className="font-semibold text-sm">Form Checkout</h4>
            <Field label="Proyek">
              <Select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                {db.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </Field>
            <Field label="PIC (Penanggung Jawab)">
              <Select value={picId} onChange={(e) => setPicId(e.target.value)}>
                {db.employees.filter((e) => e.active).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </Select>
            </Field>
            <Field label="Target Kembali">
              <Input type="date" value={expectedReturn} onChange={(e) => setExpectedReturn(e.target.value)} />
            </Field>
            <Field label="Catatan">
              <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>

            <div className="border-t pt-3">
              <div className="text-xs font-semibold text-slate-600 mb-2">KERANJANG ({cart.length})</div>
              {cart.length === 0 && <div className="text-xs text-slate-400 py-3 text-center">Klik item untuk menambahkan</div>}
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {cart.map((l) => {
                  const it = db.inventory.find((x) => x.id === l.itemId)!;
                  return (
                    <div key={l.itemId} className="flex items-center gap-2 bg-white p-2 rounded border">
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium truncate">{it.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono">{it.code}</div>
                      </div>
                      <input type="number" value={l.qty} min={1} max={it.available}
                        onChange={(e) => setQty(l.itemId, Math.min(it.available, +e.target.value))}
                        className="w-14 px-1.5 py-1 text-xs border rounded text-center" />
                      <button onClick={() => removeItem(l.itemId)} className="text-rose-500 text-xs px-1">×</button>
                    </div>
                  );
                })}
              </div>
              {cart.length > 0 && (
                <div className="text-xs mt-2 pt-2 border-t flex justify-between">
                  <span>Estimasi nilai dipinjam:</span>
                  <b>{fmtIDR(cart.reduce((s, l) => s + (db.inventory.find((x) => x.id === l.itemId)?.unitValue ?? 0) * l.qty, 0))}</b>
                </div>
              )}
            </div>

            <Button className="w-full justify-center" onClick={submit} disabled={cart.length === 0}>Proses Checkout</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
