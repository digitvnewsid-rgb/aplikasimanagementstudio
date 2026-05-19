import { useMemo, useState } from "react";
import { setDB, useDB, uid, lineTotal, invoiceTotal } from "../store";
import type { Invoice, InvoiceLine, InvoiceUnit } from "../types";
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Table, Textarea, fmtDate, fmtIDR } from "../components/ui";
import { exportInvoicePdf, exportInvoiceExcel } from "../lib/export";
import { UNITS, statusTone, statusLabel, computeStatus, detailBreakdown } from "../lib/invoice";

const emptyLine = (): InvoiceLine => ({ id: uid("il"), item: "", qty: 1, unit: "unit", duration: 1, price: 0, ppn: false, discount: 0 });
const empty = (): Omit<Invoice, "id"> => ({
  number: "INV/" + new Date().getFullYear() + "/" + String(new Date().getMonth() + 1).padStart(2, "0") + "/" + String(Math.floor(Math.random() * 999) + 1).padStart(3, "0"),
  projectId: "", lines: [emptyLine()], amount: 0, paid: 0,
  issueDate: new Date().toISOString().slice(0, 10),
  dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  status: "belum_dibayar", notes: "",
});

export function InvoicesPage() {
  const db = useDB();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Invoice | null>(null);
  const [form, setForm] = useState(empty());
  const [payOpen, setPayOpen] = useState<Invoice | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [detail, setDetail] = useState<Invoice | null>(null);
  const formTotal = useMemo(() => invoiceTotal(form.lines), [form.lines]);

  const openNew = () => { setEditing(null); setForm({ ...empty(), projectId: db.projects[0]?.id ?? "" }); setOpen(true); };
  const openEdit = (i: Invoice) => {
    setEditing(i);
    setForm({ number: i.number, projectId: i.projectId, lines: i.lines.length ? i.lines.map(l => ({ ...l })) : [emptyLine()], amount: i.amount, paid: i.paid, issueDate: i.issueDate, dueDate: i.dueDate, status: i.status, notes: i.notes ?? "" });
    setOpen(true);
  };
  const save = () => {
    if (!form.projectId) return alert("Proyek wajib dipilih");
    if (!form.lines.some(l => l.item)) return alert("Minimal 1 item harus diisi");
    const total = invoiceTotal(form.lines);
    setDB(d => {
      const data: Invoice = { id: editing?.id ?? uid("i"), ...form, amount: total, status: computeStatus({ ...form, amount: total } as Invoice) };
      if (editing) { const idx = d.invoices.findIndex(x => x.id === editing.id); d.invoices[idx] = data; }
      else d.invoices.unshift(data);
    });
    setOpen(false);
  };
  const del = (i: Invoice) => { if (!confirm("Hapus invoice " + i.number + "?")) return; setDB(d => { d.invoices = d.invoices.filter(x => x.id !== i.id); d.cash = d.cash.filter(t => t.invoiceId !== i.id); }); };
  const addLine = () => setForm({ ...form, lines: [...form.lines, emptyLine()] });
  const updateLine = (i: number, l: Partial<InvoiceLine>) => { const a = [...form.lines]; a[i] = { ...a[i], ...l }; setForm({ ...form, lines: a }); };
  const removeLine = (i: number) => { if (form.lines.length <= 1) return; setForm({ ...form, lines: form.lines.filter((_, x) => x !== i) }); };
  const openPay = (i: Invoice) => { setPayOpen(i); setPayAmount(i.amount - i.paid); setPayDate(new Date().toISOString().slice(0, 10)); };
  const recordPayment = () => {
    if (!payOpen || payAmount <= 0 || payAmount > payOpen.amount - payOpen.paid) return alert("Jumlah tidak valid");
    setDB(d => {
      const inv = d.invoices.find(x => x.id === payOpen.id)!;
      inv.paid += payAmount; inv.status = computeStatus(inv);
      d.cash.unshift({ id: uid("t"), date: payDate, type: "masuk", category: "pembayaran_invoice", amount: payAmount, description: "Pembayaran " + inv.number, projectId: inv.projectId, invoiceId: inv.id });
    });
    setPayOpen(null);
  };

  return (
    <div>
      <PageHeader title="Manajemen Invoice" subtitle="Kwitansi dengan item, qty, durasi, harga, PPN, dan diskon" action={
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => db.invoices[0] && exportInvoicePdf(db, db.invoices[0])} disabled={!db.invoices.length}>Download PDF Contoh</Button>
          <Button variant="ghost" onClick={() => db.invoices[0] && exportInvoiceExcel(db, db.invoices[0])} disabled={!db.invoices.length}>Download Excel Contoh</Button>
          <Button onClick={openNew} disabled={!db.projects.length}>+ Invoice Baru</Button>
        </div>
      } />

      <Card>
        {!db.invoices.length ? <EmptyState icon="🧾" title="Belum ada invoice" /> : (
          <Table headers={["No Invoice", "Proyek", "Item", "Subtotal", "PPN", "Total", "Dibayar", "Sisa", "Status", ""]}>
            {db.invoices.map(i => {
              const p = db.projects.find(x => x.id === i.projectId);
              const st = computeStatus(i);
              const bd = detailBreakdown(i);
              return (
                <tr key={i.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-mono text-xs">{i.number}</td>
                  <td className="px-4 py-2.5 text-sm">{p?.name}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-500">{i.lines.length} item</td>
                  <td className="px-4 py-2.5 text-sm">{fmtIDR(bd.afterDiscount)}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-500">{fmtIDR(bd.ppnTotal)}</td>
                  <td className="px-4 py-2.5 font-medium">{fmtIDR(i.amount)}</td>
                  <td className="px-4 py-2.5 text-emerald-700">{fmtIDR(i.paid)}</td>
                  <td className="px-4 py-2.5 font-medium">{fmtIDR(i.amount - i.paid)}</td>
                  <td className="px-4 py-2.5"><Badge tone={statusTone[st]}>{statusLabel[st]}</Badge></td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <Button size="sm" variant="secondary" onClick={() => setDetail(i)}>Kwitansi</Button>
                    <Button size="sm" variant="ghost" onClick={() => exportInvoicePdf(db, i)}>PDF</Button>
                    <Button size="sm" variant="ghost" onClick={() => exportInvoiceExcel(db, i)}>Excel</Button>
                    {st !== "lunas" && <Button size="sm" variant="success" onClick={() => openPay(i)}>Bayar</Button>}
                    <Button size="sm" variant="ghost" onClick={() => openEdit(i)}>Edit</Button>
                    <Button size="sm" variant="ghost" onClick={() => del(i)} className="text-rose-600">Hapus</Button>
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit Invoice / Kwitansi" : "Invoice / Kwitansi Baru"} size="xl">
        <div className="grid grid-cols-2 gap-3 mb-4">
          <Field label="No Invoice"><Input value={form.number} onChange={e => setForm({ ...form, number: e.target.value })} /></Field>
          <Field label="Proyek"><Select value={form.projectId} onChange={e => setForm({ ...form, projectId: e.target.value })}><option value="">-- Pilih Proyek --</option>{db.projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
          <Field label="Tanggal Terbit"><Input type="date" value={form.issueDate} onChange={e => setForm({ ...form, issueDate: e.target.value })} /></Field>
          <Field label="Jatuh Tempo"><Input type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} /></Field>
          <div className="col-span-2"><Field label="Catatan"><Textarea rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="cth: DP 50%, Pelunasan, Termin ke-2..." /></Field></div>
        </div>
        <div className="border-t border-slate-200 pt-4">
          <div className="flex items-center justify-between mb-3">
            <div><h4 className="font-semibold text-sm">Item Kwitansi</h4><p className="text-xs text-slate-500">Item jasa/produk, qty, satuan, durasi, harga, PPN, diskon</p></div>
            <Button size="sm" variant="secondary" onClick={addLine}>+ Tambah Item</Button>
          </div>
          <div className="space-y-2">
            <div className="grid grid-cols-12 gap-1.5 text-[10px] font-semibold text-slate-500 uppercase px-1">
              <div className="col-span-3">Item / Jasa</div><div className="col-span-1">Qty</div><div className="col-span-1">Satuan</div><div className="col-span-1">Durasi</div><div className="col-span-2">Harga / Unit</div><div className="col-span-1">Diskon %</div><div className="col-span-1">PPN</div><div className="col-span-1 text-right">Subtotal</div><div className="col-span-1" />
            </div>
            {form.lines.map((l, i) => {
              const sub = lineTotal(l);
              return (
                <div key={l.id} className="grid grid-cols-12 gap-1.5 items-center bg-slate-50 rounded-lg p-2">
                  <div className="col-span-3"><Input value={l.item} onChange={e => updateLine(i, { item: e.target.value })} placeholder="Nama item/jasa" className="text-xs" /></div>
                  <div className="col-span-1"><Input type="number" min={1} value={l.qty} onChange={e => updateLine(i, { qty: +e.target.value })} className="text-xs text-center" /></div>
                  <div className="col-span-1"><Select value={l.unit} onChange={e => updateLine(i, { unit: e.target.value as InvoiceUnit })} className="text-xs">{UNITS.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}</Select></div>
                  <div className="col-span-1"><Input type="number" min={1} value={l.duration} onChange={e => updateLine(i, { duration: +e.target.value })} className="text-xs text-center" /></div>
                  <div className="col-span-2"><Input type="number" min={0} value={l.price} onChange={e => updateLine(i, { price: +e.target.value })} className="text-xs text-right" /></div>
                  <div className="col-span-1"><Input type="number" min={0} max={100} value={l.discount} onChange={e => updateLine(i, { discount: +e.target.value })} className="text-xs text-center" /></div>
                  <div className="col-span-1 flex justify-center"><label className="flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={l.ppn} onChange={e => updateLine(i, { ppn: e.target.checked })} className="w-4 h-4 rounded" /></label></div>
                  <div className="col-span-1 text-right"><div className="text-xs font-semibold text-slate-800">{fmtIDR(sub)}</div>{l.ppn && <div className="text-[9px] text-emerald-600">+PPN</div>}{l.discount > 0 && <div className="text-[9px] text-rose-600">-{l.discount}%</div>}</div>
                  <div className="col-span-1 text-right"><Button size="sm" variant="ghost" onClick={() => removeLine(i)} className="text-rose-500 text-xs px-1" disabled={form.lines.length <= 1}>Hapus</Button></div>
                </div>
              );
            })}
          </div>
          {(() => { const bd = detailBreakdown({ ...form, amount: formTotal } as Invoice); return (
            <div className="mt-4 p-4 bg-gradient-to-r from-slate-50 to-indigo-50 rounded-xl border border-slate-200">
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 text-sm">
                <div className="text-center"><div className="text-xs text-slate-500">Subtotal</div><div className="font-bold text-slate-800">{fmtIDR(bd.subtotal)}</div></div>
                <div className="text-center"><div className="text-xs text-slate-500">Diskon</div><div className="font-bold text-rose-600">-{fmtIDR(bd.discountTotal)}</div></div>
                <div className="text-center"><div className="text-xs text-slate-500">Setelah Diskon</div><div className="font-bold text-slate-800">{fmtIDR(bd.afterDiscount)}</div></div>
                <div className="text-center"><div className="text-xs text-slate-500">PPN 11%</div><div className="font-bold text-emerald-700">+{fmtIDR(bd.ppnTotal)}</div></div>
                <div className="text-center bg-indigo-100 rounded-lg p-2"><div className="text-xs text-indigo-600 font-medium">TOTAL</div><div className="font-bold text-indigo-800 text-lg">{fmtIDR(bd.grandTotal)}</div></div>
              </div>
            </div>
          ); })()}
        </div>
        <div className="flex justify-end gap-2 mt-5"><Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button><Button onClick={save}>Simpan Invoice</Button></div>
      </Modal>

      <Modal open={!!detail} onClose={() => setDetail(null)} title={"Kwitansi - " + (detail?.number ?? "")} size="lg">
        {detail && (() => {
          const p = db.projects.find(x => x.id === detail.projectId);
          const client = p ? db.clients.find(c => c.id === p.clientId) : null;
          const bd = detailBreakdown(detail);
          const st = computeStatus(detail);
          return (
            <div>
              <div className="bg-gradient-to-r from-indigo-600 to-purple-700 text-white rounded-xl p-5 mb-4">
                <div className="flex items-center justify-between">
                  <div><div className="text-xs text-indigo-200 uppercase tracking-wider">Kwitansi / Invoice</div><div className="text-2xl font-bold mt-1">{detail.number}</div></div>
                  <div className="text-right"><Badge tone={statusTone[st]}>{statusLabel[st]}</Badge><div className="text-xs text-indigo-200 mt-2">Terbit: {fmtDate(detail.issueDate)}</div><div className="text-xs text-indigo-200">Jatuh Tempo: {fmtDate(detail.dueDate)}</div></div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
                <div className="bg-slate-50 p-3 rounded-lg"><div className="text-xs text-slate-500 mb-1">Kepada</div><div className="font-semibold">{client?.name ?? "-"}</div><div className="text-slate-600">{client?.contact}</div><div className="text-xs text-slate-500">{client?.email}</div></div>
                <div className="bg-slate-50 p-3 rounded-lg"><div className="text-xs text-slate-500 mb-1">Proyek</div><div className="font-semibold">{p?.name ?? "-"}</div><div className="text-xs text-slate-500 font-mono">{p?.code}</div></div>
              </div>
              <Table headers={["No", "Item / Jasa", "Qty", "Satuan", "Durasi", "Harga", "Diskon", "PPN", "Subtotal"]}>
                {detail.lines.map((l, i) => {
                  const base = l.qty * l.duration * l.price;
                  const disc = base * l.discount / 100;
                  const afterDisc = base - disc;
                  const ppnAmt = l.ppn ? afterDisc * 0.11 : 0;
                  const total = afterDisc + ppnAmt;
                  return (
                    <tr key={l.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2 text-center text-xs">{i + 1}</td>
                      <td className="px-4 py-2 font-medium text-sm">{l.item}</td>
                      <td className="px-4 py-2 text-center">{l.qty}</td>
                      <td className="px-4 py-2 text-center text-xs">{l.unit}</td>
                      <td className="px-4 py-2 text-center">{l.duration}</td>
                      <td className="px-4 py-2 text-right text-xs">{fmtIDR(l.price)}</td>
                      <td className="px-4 py-2 text-center text-xs">{l.discount > 0 ? l.discount + "%" : "-"}</td>
                      <td className="px-4 py-2 text-center text-xs">{l.ppn ? "Ya" : "-"}</td>
                      <td className="px-4 py-2 text-right font-medium text-sm">{fmtIDR(total)}</td>
                    </tr>
                  );
                })}
              </Table>
              <div className="mt-4 flex justify-end"><div className="w-72 space-y-1.5 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span>{fmtIDR(bd.subtotal)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Diskon</span><span className="text-rose-600">-{fmtIDR(bd.discountTotal)}</span></div>
                <div className="flex justify-between border-t pt-1"><span className="text-slate-500">Setelah Diskon</span><span>{fmtIDR(bd.afterDiscount)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">PPN 11%</span><span className="text-emerald-700">+{fmtIDR(bd.ppnTotal)}</span></div>
                <div className="flex justify-between border-t-2 border-slate-300 pt-2 text-base font-bold"><span>TOTAL</span><span className="text-indigo-700">{fmtIDR(detail.amount)}</span></div>
                <div className="flex justify-between text-xs text-slate-500 pt-1"><span>Terbayar</span><span className="text-emerald-700">{fmtIDR(detail.paid)}</span></div>
                <div className="flex justify-between text-sm font-semibold"><span>Sisa</span><span className={detail.amount - detail.paid > 0 ? "text-rose-700" : "text-emerald-700"}>{fmtIDR(detail.amount - detail.paid)}</span></div>
              </div></div>
              {detail.notes && <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm"><span className="font-medium text-amber-800">Catatan:</span> {detail.notes}</div>}
              <div className="flex justify-end gap-2 mt-5">
                <Button variant="secondary" onClick={() => exportInvoicePdf(db, detail)}>Download PDF</Button>
                <Button variant="ghost" onClick={() => exportInvoiceExcel(db, detail)}>Download Excel</Button>
                {st !== "lunas" && <Button variant="success" onClick={() => { setDetail(null); openPay(detail); }}>Catat Pembayaran</Button>}
              </div>
            </div>
          );
        })()}
      </Modal>

      <Modal open={!!payOpen} onClose={() => setPayOpen(null)} title="Catat Pembayaran">
        {payOpen && <div>
          <div className="bg-slate-50 p-3 rounded-lg mb-4 text-sm"><div className="font-mono text-xs text-slate-500">{payOpen.number}</div><div className="flex justify-between mt-1"><span>Total</span><b>{fmtIDR(payOpen.amount)}</b></div><div className="flex justify-between"><span>Sudah dibayar</span><b className="text-emerald-700">{fmtIDR(payOpen.paid)}</b></div><div className="flex justify-between border-t mt-1 pt-1"><span>Sisa</span><b>{fmtIDR(payOpen.amount - payOpen.paid)}</b></div></div>
          <div className="grid grid-cols-2 gap-3"><Field label="Jumlah Pembayaran"><Input type="number" value={payAmount} onChange={e => setPayAmount(+e.target.value)} /></Field><Field label="Tanggal"><Input type="date" value={payDate} onChange={e => setPayDate(e.target.value)} /></Field></div>
          <div className="flex justify-end gap-2 mt-5"><Button variant="secondary" onClick={() => setPayOpen(null)}>Batal</Button><Button variant="success" onClick={recordPayment}>Catat Pembayaran</Button></div>
        </div>}
      </Modal>
    </div>
  );
}
