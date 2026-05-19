import { useState } from "react";
import { setDB, useDB } from "../store";
import type { Checkout } from "../types";
import { Badge, Button, Card, EmptyState, Modal, PageHeader, Table, fmtDate, fmtIDR } from "../components/ui";

export function ReturnsPage() {
  const db = useDB();
  const [target, setTarget] = useState<Checkout | null>(null);
  const [draft, setDraft] = useState<Record<string, { returnedQty: number; damagedQty: number; lostQty: number }>>({});

  const open = (c: Checkout) => {
    setTarget(c);
    const d: typeof draft = {};
    c.lines.forEach((l) => {
      const remaining = l.qty - l.returnedQty - l.lostQty;
      d[l.itemId] = { returnedQty: remaining, damagedQty: 0, lostQty: 0 };
    });
    setDraft(d);
  };

  const today = new Date().toISOString().slice(0, 10);
  const pending = db.checkouts.filter((c) => c.status !== "selesai");

  // re-compute statuses when reading
  pending.forEach((c) => {
    if (c.status !== "selesai" && c.expectedReturnDate < today && c.status !== "telat") {
      // we won't mutate db here; visual override only
    }
  });

  const submit = () => {
    if (!target) return;
    const errors: string[] = [];
    target.lines.forEach((l) => {
      const d = draft[l.itemId];
      const remaining = l.qty - l.returnedQty - l.lostQty;
      const total = d.returnedQty + d.lostQty;
      if (total > remaining) errors.push(`Item ${l.itemId}: total kembali + hilang melebihi sisa pinjaman.`);
      if (d.damagedQty > d.returnedQty) errors.push(`Item ${l.itemId}: rusak melebihi yang dikembalikan.`);
    });
    if (errors.length) return alert(errors.join("\n"));

    setDB((data) => {
      const co = data.checkouts.find((x) => x.id === target.id)!;
      co.lines = co.lines.map((l) => {
        const d = draft[l.itemId];
        return { ...l, returnedQty: l.returnedQty + d.returnedQty, damagedQty: l.damagedQty + d.damagedQty, lostQty: l.lostQty + d.lostQty };
      });
      // restore available inventory only for items returned in good condition + damaged still returned
      co.lines.forEach((_, idx) => {
        const orig = target.lines[idx];
        const d = draft[orig.itemId];
        const item = data.inventory.find((i) => i.id === orig.itemId)!;
        // returned (good or damaged) becomes available again; lost decreases qty/value
        item.available = Math.min(item.qty, item.available + d.returnedQty);
        if (d.lostQty > 0) {
          item.qty = Math.max(0, item.qty - d.lostQty);
          if (item.condition === "baik") item.condition = "hilang";
        }
        if (d.damagedQty > 0 && (item.condition === "baik")) {
          item.condition = "rusak_ringan";
        }
      });
      // set status
      const allReturned = co.lines.every((l) => l.returnedQty + l.lostQty >= l.qty);
      const someReturned = co.lines.some((l) => l.returnedQty + l.lostQty > 0);
      if (allReturned) co.status = "selesai";
      else if (someReturned) co.status = "sebagian_dikembalikan";
      co.actualReturnDate = today;
    });
    setTarget(null);
  };

  // Compute discrepancy alerts across history
  const allAlerts: { co: Checkout; type: "telat" | "rusak" | "hilang"; msg: string }[] = [];
  db.checkouts.forEach((c) => {
    if (c.status !== "selesai" && c.expectedReturnDate < today) {
      allAlerts.push({ co: c, type: "telat", msg: `Checkout ${c.number} terlambat dikembalikan` });
    }
    c.lines.forEach((l) => {
      const item = db.inventory.find((i) => i.id === l.itemId);
      if (l.lostQty > 0) allAlerts.push({ co: c, type: "hilang", msg: `${l.lostQty}× ${item?.name} HILANG (${c.number})` });
      if (l.damagedQty > 0) allAlerts.push({ co: c, type: "rusak", msg: `${l.damagedQty}× ${item?.name} rusak (${c.number})` });
    });
  });

  return (
    <div>
      <PageHeader title="Pengembalian Alat" subtitle="Bandingkan alat yang dikembalikan dengan yang dipinjam" />

      {allAlerts.length > 0 && (
        <Card className="mb-5 border-amber-300 bg-amber-50">
          <div className="p-4">
            <div className="font-semibold text-amber-900 mb-2 flex items-center gap-2">⚠️ Peringatan ({allAlerts.length})</div>
            <ul className="text-sm text-amber-900 space-y-0.5 list-disc pl-5">
              {allAlerts.slice(0, 8).map((a, i) => <li key={i}>{a.msg}</li>)}
            </ul>
          </div>
        </Card>
      )}

      <Card>
        <div className="px-5 py-3 border-b border-slate-200 font-semibold">Checkout Aktif</div>
        {pending.length === 0 ? <EmptyState icon="✅" title="Semua alat sudah dikembalikan" /> : (
          <Table headers={["No", "Proyek", "PIC", "Target Kembali", "Sisa Item", "Status", ""]}>
            {pending.map((c) => {
              const p = db.projects.find((x) => x.id === c.projectId);
              const pic = db.employees.find((x) => x.id === c.picEmployeeId);
              const sisa = c.lines.reduce((s, l) => s + (l.qty - l.returnedQty - l.lostQty), 0);
              const od = c.expectedReturnDate < today;
              return (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-mono text-xs">{c.number}</td>
                  <td className="px-4 py-2.5">{p?.name}</td>
                  <td className="px-4 py-2.5">{pic?.name}</td>
                  <td className="px-4 py-2.5">
                    <div className={od ? "text-rose-600 font-medium" : ""}>{fmtDate(c.expectedReturnDate)}</div>
                    {od && <Badge tone="red">Telat</Badge>}
                  </td>
                  <td className="px-4 py-2.5 font-medium">{sisa} unit</td>
                  <td className="px-4 py-2.5">
                    <Badge tone={c.status === "sebagian_dikembalikan" ? "amber" : "indigo"}>
                      {c.status === "sebagian_dikembalikan" ? "Sebagian" : "Dipinjam"}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Button size="sm" onClick={() => open(c)}>Proses Pengembalian</Button>
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>

      <Modal open={!!target} onClose={() => setTarget(null)} title={`Pengembalian — ${target?.number}`} size="lg">
        {target && (
          <div>
            <div className="bg-slate-50 p-3 rounded-lg mb-4 text-sm grid grid-cols-2 gap-2">
              <div><span className="text-slate-500">Proyek: </span>{db.projects.find((p) => p.id === target.projectId)?.name}</div>
              <div><span className="text-slate-500">PIC: </span>{db.employees.find((e) => e.id === target.picEmployeeId)?.name}</div>
              <div><span className="text-slate-500">Pinjam: </span>{fmtDate(target.checkoutDate)}</div>
              <div><span className="text-slate-500">Target: </span>{fmtDate(target.expectedReturnDate)}</div>
            </div>

            <Table headers={["Item", "Dipinjam", "Sudah Kembali", "Sisa", "Kembali Sekarang", "Rusak", "Hilang", "Diskrepansi"]}>
              {target.lines.map((l) => {
                const item = db.inventory.find((i) => i.id === l.itemId)!;
                const remaining = l.qty - l.returnedQty - l.lostQty;
                const d = draft[l.itemId] ?? { returnedQty: 0, damagedQty: 0, lostQty: 0 };
                const disc = remaining - d.returnedQty - d.lostQty;
                return (
                  <tr key={l.itemId}>
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-sm">{item.name}</div>
                      <div className="text-xs text-slate-500 font-mono">{item.code}</div>
                    </td>
                    <td className="px-4 py-2.5">{l.qty}</td>
                    <td className="px-4 py-2.5">{l.returnedQty}</td>
                    <td className="px-4 py-2.5 font-medium">{remaining}</td>
                    <td className="px-4 py-2.5">
                      <input type="number" min={0} max={remaining} value={d.returnedQty}
                        onChange={(e) => setDraft({ ...draft, [l.itemId]: { ...d, returnedQty: +e.target.value } })}
                        className="w-16 px-2 py-1 border rounded text-sm" />
                    </td>
                    <td className="px-4 py-2.5">
                      <input type="number" min={0} max={d.returnedQty} value={d.damagedQty}
                        onChange={(e) => setDraft({ ...draft, [l.itemId]: { ...d, damagedQty: +e.target.value } })}
                        className="w-16 px-2 py-1 border rounded text-sm" />
                    </td>
                    <td className="px-4 py-2.5">
                      <input type="number" min={0} max={remaining} value={d.lostQty}
                        onChange={(e) => setDraft({ ...draft, [l.itemId]: { ...d, lostQty: +e.target.value } })}
                        className="w-16 px-2 py-1 border rounded text-sm" />
                    </td>
                    <td className="px-4 py-2.5">
                      {disc > 0 ? <Badge tone="red">−{disc} belum kembali</Badge> :
                       d.damagedQty > 0 ? <Badge tone="amber">{d.damagedQty} rusak</Badge> :
                       <Badge tone="green">OK</Badge>}
                    </td>
                  </tr>
                );
              })}
            </Table>

            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
              ℹ️ Item yang dilaporkan <b>hilang</b> akan mengurangi total stok inventaris (estimasi kerugian: {fmtIDR(
                target.lines.reduce((s, l) => {
                  const it = db.inventory.find((i) => i.id === l.itemId)!;
                  return s + (draft[l.itemId]?.lostQty ?? 0) * it.unitValue;
                }, 0)
              )}).
            </div>

            <div className="flex justify-end gap-2 mt-5">
              <Button variant="secondary" onClick={() => setTarget(null)}>Batal</Button>
              <Button onClick={submit}>Catat Pengembalian</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
