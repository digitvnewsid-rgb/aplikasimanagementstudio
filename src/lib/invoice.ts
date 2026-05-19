import type { Invoice, InvoiceUnit } from "../types";

export const UNITS: { value: InvoiceUnit; label: string }[] = [
  { value: "unit", label: "Unit" }, { value: "hari", label: "Hari" }, { value: "jam", label: "Jam" },
  { value: "paket", label: "Paket" }, { value: "bulan", label: "Bulan" }, { value: "meter", label: "Meter" }, { value: "lembar", label: "Lembar" },
];

export const statusTone = { lunas: "green", belum_dibayar: "amber", sebagian: "blue", jatuh_tempo: "red" } as const;
export const statusLabel = { lunas: "Lunas", belum_dibayar: "Belum Dibayar", sebagian: "Sebagian", jatuh_tempo: "Jatuh Tempo" } as const;

export const computeStatus = (i: Invoice): Invoice["status"] => {
  if (i.paid >= i.amount) return "lunas";
  if (i.paid > 0) return "sebagian";
  if (i.dueDate < new Date().toISOString().slice(0, 10)) return "jatuh_tempo";
  return "belum_dibayar";
};

export const detailBreakdown = (inv: Invoice) => {
  const subtotal = inv.lines.reduce((s, l) => s + l.qty * l.duration * l.price, 0);
  const discountTotal = inv.lines.reduce((s, l) => s + l.qty * l.duration * l.price * l.discount / 100, 0);
  const afterDiscount = subtotal - discountTotal;
  const ppnTotal = inv.lines.reduce((s, l) => {
    const b = l.qty * l.duration * l.price * (1 - l.discount / 100);
    return s + (l.ppn ? b * 0.11 : 0);
  }, 0);
  return { subtotal, discountTotal, afterDiscount, ppnTotal, grandTotal: afterDiscount + ppnTotal };
};
