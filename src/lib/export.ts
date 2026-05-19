import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import type { DB } from "../store";
import type { Invoice } from "../types";
import type { ReportData } from "./reporting";
import { getCompanySettings, getLogoBase64 } from "./brand";

const idr = (n: number) => `Rp ${Number(n || 0).toLocaleString("id-ID")}`;
const dd = (s?: string) =>
  s ? new Date(s).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : "-";

const gray = (n: number): [number, number, number] => [n, n, n];

// ═══════════════════════════════════════════════════════════════════════════════
// REPORT PDF
// ═══════════════════════════════════════════════════════════════════════════════
export async function exportReportPdf(data: ReportData) {
  try {
    const cs = getCompanySettings();
    const logo = await getLogoBase64();
    const orientation = data.headers.length > 7 ? "landscape" : "portrait";
    const doc = new jsPDF({ orientation, unit: "mm", format: "a4" });
    const W = doc.internal.pageSize.getWidth();

    // ── Header ──
    let y = 12;
    if (logo) { try { doc.addImage(logo, "PNG", 14, y - 4, 28, 18, undefined, "FAST"); } catch {} }
    const lx = logo ? 46 : 14;
    doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.setTextColor(...gray(30));
    doc.text(cs.companyFull, lx, y + 2);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...gray(120));
    doc.text(cs.tagline, lx, y + 8);
    doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.setTextColor(...gray(30));
    doc.text(data.title, W - 14, y + 2, { align: "right" });
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...gray(120));
    doc.text(data.subtitle, W - 14, y + 8, { align: "right" });
    y += 16;
    doc.setDrawColor(...gray(200)); doc.setLineWidth(0.3); doc.line(14, y, W - 14, y);
    y += 6;

    // ── Summary ──
    if (data.summary.length > 0) {
      const cols = Math.min(data.summary.length, 5);
      const bw = (W - 28) / cols;
      data.summary.slice(0, cols).forEach((s, i) => {
        const x = 14 + i * bw;
        doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(...gray(130));
        doc.text(s.label, x + 2, y + 4);
        doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); doc.setTextColor(...gray(30));
        doc.text(String(s.value), x + 2, y + 10);
      });
      y += 16;
    }

    // ── Table ──
    const moneyLike = (h: string) => /nilai|biaya|margin|dibayar|sisa|jumlah|rate|terbayar|kas|freelance|manual|total/i.test(h);
    autoTable(doc, {
      startY: y,
      head: [data.headers],
      body: data.rows.map((row) => row.map((cell, ci) => typeof cell !== "number" ? String(cell) : moneyLike(data.headers[ci] ?? "") ? idr(cell) : cell.toLocaleString("id-ID"))),
      styles: { fontSize: 7.5, cellPadding: 2.2, textColor: gray(40), lineColor: gray(220), lineWidth: 0.1 },
      headStyles: { fillColor: gray(50), textColor: [255, 255, 255] as [number, number, number], fontStyle: "bold" },
      alternateRowStyles: { fillColor: [250, 250, 250] as [number, number, number] },
      margin: { left: 14, right: 14 },
      theme: "grid",
    });

    // ── Footer ──
    const total = doc.getNumberOfPages();
    const H = doc.internal.pageSize.getHeight();
    for (let i = 1; i <= total; i++) {
      doc.setPage(i);
      doc.setDrawColor(...gray(200)); doc.setLineWidth(0.3); doc.line(14, H - 12, W - 14, H - 12);
      doc.setFontSize(7); doc.setTextColor(...gray(150));
      doc.text(cs.companyFull, 14, H - 7);
      doc.text(`Halaman ${i}/${total}`, W - 14, H - 7, { align: "right" });
    }
    doc.save(`${data.filename}.pdf`);
  } catch (err: any) {
    console.error("Export PDF error:", err);
    alert("Gagal export PDF: " + (err?.message || "Error"));
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// REPORT EXCEL
// ═══════════════════════════════════════════════════════════════════════════════
export function exportReportExcel(data: ReportData) {
  try {
    const cs = getCompanySettings();
    const wb = XLSX.utils.book_new();
    const rows: Array<Array<string | number>> = [
      [cs.companyFull + "  |  " + cs.companyShort],
      [cs.tagline], [],
      [data.title], [data.subtitle], [],
    ];
    if (data.summary.length) {
      rows.push(["RINGKASAN"]);
      data.summary.forEach((s) => rows.push([s.label, typeof s.value === "number" ? s.value : String(s.value)]));
      rows.push([]);
    }
    rows.push(data.headers);
    data.rows.forEach((r) => rows.push(r));
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = data.headers.map((h) => ({ wch: Math.max(16, h.length + 4) }));
    XLSX.utils.book_append_sheet(wb, ws, data.title.slice(0, 31));
    XLSX.writeFile(wb, `${data.filename}.xlsx`);
  } catch (err: any) {
    console.error("Export Excel error:", err);
    alert("Gagal export Excel: " + (err?.message || "Error"));
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// INVOICE PDF — Simple & Elegant
// ═══════════════════════════════════════════════════════════════════════════════
export async function exportInvoicePdf(db: DB, invoice: Invoice) {
  try {
    const cs = getCompanySettings();
    const logo = await getLogoBase64();
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const W = doc.internal.pageSize.getWidth();
    const H = doc.internal.pageSize.getHeight();

    const project = db.projects.find((p) => p.id === invoice.projectId);
    const client = project ? db.clients.find((c) => c.id === project.clientId) : null;
    const today = new Date().toISOString().slice(0, 10);
    const statusText =
      invoice.paid >= invoice.amount ? "LUNAS" :
      invoice.paid > 0 ? "SEBAGIAN DIBAYAR" :
      invoice.dueDate < today ? "JATUH TEMPO" : "BELUM DIBAYAR";

    let y = 14;

    // ── KOP SURAT — Logo kiri, identitas kanan ──
    if (logo) { try { doc.addImage(logo, "PNG", 14, y - 2, 32, 20, undefined, "FAST"); } catch {} }
    const lx = logo ? 50 : 14;
    doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.setTextColor(...gray(25));
    doc.text(cs.companyFull, lx, y + 3);
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(...gray(100));
    doc.text(cs.tagline, lx, y + 9);
    if (cs.address) { doc.setFontSize(8); doc.text(cs.address, lx, y + 14); }
    const contactLine = [cs.phone, cs.email, cs.website].filter(Boolean).join("  •  ");
    if (contactLine) { doc.setFontSize(7.5); doc.setTextColor(...gray(130)); doc.text(contactLine, lx, y + 19); }

    y += 24;
    doc.setDrawColor(...gray(180)); doc.setLineWidth(0.4); doc.line(14, y, W - 14, y);
    y += 8;

    // ── JUDUL INVOICE ──
    doc.setFont("helvetica", "bold"); doc.setFontSize(18); doc.setTextColor(...gray(25));
    doc.text("INVOICE", 14, y);
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(...gray(100));
    doc.text(statusText, W - 14, y, { align: "right" });
    y += 8;

    // ── INFO 2 kolom simpel ──
    doc.setFontSize(8.5);
    const leftCol = [
      ["No. Invoice", invoice.number],
      ["Tanggal", dd(invoice.issueDate)],
      ["Jatuh Tempo", dd(invoice.dueDate)],
      ["Catatan", invoice.notes || "-"],
    ];
    const rightCol = [
      ["Kepada", client?.name ?? "-"],
      ["Kontak", client?.contact ?? "-"],
      ["Proyek", project?.name ?? "-"],
      ["Kode", project?.code ?? "-"],
    ];
    leftCol.forEach(([k, v], i) => {
      doc.setTextColor(...gray(130)); doc.setFont("helvetica", "normal");
      doc.text(k, 14, y + i * 6);
      doc.setTextColor(...gray(30)); doc.setFont("helvetica", "bold");
      doc.text(": " + v, 46, y + i * 6);
    });
    rightCol.forEach(([k, v], i) => {
      doc.setTextColor(...gray(130)); doc.setFont("helvetica", "normal");
      doc.text(k, W / 2 + 8, y + i * 6);
      doc.setTextColor(...gray(30)); doc.setFont("helvetica", "bold");
      const tv = v.length > 28 ? v.slice(0, 26) + "…" : v;
      doc.text(": " + tv, W / 2 + 28, y + i * 6);
    });
    y += leftCol.length * 6 + 6;

    // ── TABEL LINE ITEMS ──
    const lineRows = invoice.lines.map((l, i) => {
      const base = l.qty * l.duration * l.price;
      const disc = base * l.discount / 100;
      const afterDisc = base - disc;
      const ppnAmt = l.ppn ? afterDisc * 0.11 : 0;
      return [
        i + 1, l.item, l.qty, l.unit, l.duration,
        idr(l.price),
        l.discount > 0 ? l.discount + "%" : "-",
        l.ppn ? "11%" : "-",
        idr(afterDisc + ppnAmt),
      ];
    });

    autoTable(doc, {
      startY: y,
      head: [["No", "Item / Jasa", "Qty", "Satuan", "Durasi", "Harga", "Diskon", "PPN", "Jumlah"]],
      body: lineRows.length ? lineRows : [["", "Tidak ada item", "", "", "", "", "", "", ""]],
      styles: { fontSize: 8, cellPadding: 2.5, textColor: gray(40), lineColor: gray(210), lineWidth: 0.1 },
      headStyles: { fillColor: gray(245) as unknown as [number, number, number], textColor: gray(40), fontStyle: "bold", lineWidth: 0.1, lineColor: gray(210) },
      columnStyles: {
        0: { halign: "center", cellWidth: 9 },
        2: { halign: "center", cellWidth: 10 },
        3: { halign: "center", cellWidth: 14 },
        4: { halign: "center", cellWidth: 13 },
        5: { halign: "right" },
        6: { halign: "center", cellWidth: 14 },
        7: { halign: "center", cellWidth: 12 },
        8: { halign: "right" },
      },
      margin: { left: 14, right: 14 },
      theme: "grid",
    });

    // ── RINGKASAN TOTALS — kanan bawah, tanpa blok warna ──
    const subtotal = invoice.lines.reduce((s, l) => s + l.qty * l.duration * l.price, 0);
    const discountTotal = invoice.lines.reduce((s, l) => s + l.qty * l.duration * l.price * l.discount / 100, 0);
    const afterDiscount = subtotal - discountTotal;
    const ppnTotal = invoice.lines.reduce((s, l) => {
      const b = l.qty * l.duration * l.price * (1 - l.discount / 100);
      return s + (l.ppn ? b * 0.11 : 0);
    }, 0);

    const tblEnd = ((doc as any).lastAutoTable?.finalY || 160) + 4;
    let ty = tblEnd;
    const rX = W - 14; // right edge
    const lX = rX - 82; // left edge of totals

    const totals: [string, string][] = [
      ["Subtotal", idr(subtotal)],
      ["Diskon", "- " + idr(discountTotal)],
      ["Setelah Diskon", idr(afterDiscount)],
      ["PPN 11%", "+ " + idr(ppnTotal)],
    ];
    totals.forEach(([label, value]) => {
      doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...gray(80));
      doc.text(label, lX, ty);
      doc.setTextColor(...gray(40));
      doc.text(value, rX, ty, { align: "right" });
      ty += 5.5;
    });
    // Garis pemisah total
    doc.setDrawColor(...gray(160)); doc.setLineWidth(0.4); doc.line(lX, ty - 1, rX, ty - 1);
    ty += 3;
    doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(...gray(20));
    doc.text("TOTAL", lX, ty);
    doc.text(idr(invoice.amount), rX, ty, { align: "right" });
    ty += 7;
    doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...gray(100));
    doc.text("Terbayar", lX, ty);
    doc.text(idr(invoice.paid), rX, ty, { align: "right" });
    ty += 5;
    doc.setFont("helvetica", "bold"); doc.setFontSize(9);
    const sisa = invoice.amount - invoice.paid;
    doc.setTextColor(sisa > 0 ? 200 : 30, sisa > 0 ? 50 : 140, sisa > 0 ? 50 : 80);
    doc.text("Sisa Tagihan", lX, ty);
    doc.text(idr(sisa), rX, ty, { align: "right" });

    // ── PEMBAYARAN MELALUI — kiri bawah ──
    const payY = tblEnd;
    doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor(...gray(40));
    doc.text("Pembayaran Melalui", 14, payY);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...gray(80));
    doc.text(`Bank : ${cs.bankName}`, 14, payY + 6);
    doc.text(`Nama Rekening : ${cs.bankAccount}`, 14, payY + 11);
    doc.text(`No. Rekening : ${cs.bankNumber}`, 14, payY + 16);

    // ── FOOTER ──
    doc.setDrawColor(...gray(200)); doc.setLineWidth(0.3); doc.line(14, H - 14, W - 14, H - 14);
    doc.setFontSize(7); doc.setTextColor(...gray(160));
    doc.text(`${cs.companyFull}  •  ${cs.tagline}`, 14, H - 9);
    doc.text("Halaman 1/1", W - 14, H - 9, { align: "right" });

    doc.save(`${invoice.number.replace(/[\/]/g, "-")}.pdf`);
  } catch (err: any) {
    console.error("Export PDF Invoice error:", err);
    alert("Gagal export PDF Invoice: " + (err?.message || "Error"));
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// INVOICE EXCEL
// ═══════════════════════════════════════════════════════════════════════════════
export function exportInvoiceExcel(db: DB, invoice: Invoice) {
  try {
    const cs = getCompanySettings();
    const project = db.projects.find((p) => p.id === invoice.projectId);
    const client = project ? db.clients.find((c) => c.id === project.clientId) : null;
    const subtotal = invoice.lines.reduce((s, l) => s + l.qty * l.duration * l.price, 0);
    const discountTotal = invoice.lines.reduce((s, l) => s + l.qty * l.duration * l.price * l.discount / 100, 0);
    const afterDiscount = subtotal - discountTotal;
    const ppnTotal = invoice.lines.reduce((s, l) => { const b = l.qty * l.duration * l.price * (1 - l.discount / 100); return s + (l.ppn ? b * 0.11 : 0); }, 0);

    const rows: Array<Array<string | number>> = [
      [cs.companyFull + "  |  " + cs.companyShort], [cs.tagline], [],
      ["INVOICE / KWITANSI"], [],
      ["No. Invoice", invoice.number],
      ["Tanggal Terbit", dd(invoice.issueDate)],
      ["Jatuh Tempo", dd(invoice.dueDate)],
      ["Catatan", invoice.notes || "-"], [],
      ["Klien", client?.name ?? "-"],
      ["Kontak", client?.contact ?? "-"],
      ["Proyek", project?.name ?? "-"],
      ["Kode", project?.code ?? "-"], [],
      ["No", "Item / Jasa", "Qty", "Satuan", "Durasi", "Harga/Unit", "Diskon %", "PPN", "Subtotal"],
    ];
    invoice.lines.forEach((l, i) => {
      const base = l.qty * l.duration * l.price;
      const disc = base * l.discount / 100;
      const afterDisc = base - disc;
      const ppnAmt = l.ppn ? afterDisc * 0.11 : 0;
      rows.push([i + 1, l.item, l.qty, l.unit, l.duration, l.price, l.discount, l.ppn ? "Ya" : "Tidak", afterDisc + ppnAmt]);
    });
    rows.push([], ["", "", "", "", "", "", "Subtotal", "", subtotal]);
    rows.push(["", "", "", "", "", "", "Diskon", "", -discountTotal]);
    rows.push(["", "", "", "", "", "", "Setelah Diskon", "", afterDiscount]);
    rows.push(["", "", "", "", "", "", "PPN 11%", "", ppnTotal]);
    rows.push(["", "", "", "", "", "", "TOTAL", "", invoice.amount]);
    rows.push([], ["", "", "", "", "", "", "Terbayar", "", invoice.paid]);
    rows.push(["", "", "", "", "", "", "Sisa", "", invoice.amount - invoice.paid]);
    rows.push([], ["Pembayaran Melalui"], ["Bank", cs.bankName], ["Nama Rekening", cs.bankAccount], ["No. Rekening", cs.bankNumber]);

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [{ wch: 6 }, { wch: 34 }, { wch: 8 }, { wch: 10 }, { wch: 10 }, { wch: 18 }, { wch: 14 }, { wch: 10 }, { wch: 20 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Invoice");
    XLSX.writeFile(wb, `${invoice.number.replace(/[\/]/g, "-")}.xlsx`);
  } catch (err: any) {
    console.error("Export Excel Invoice error:", err);
    alert("Gagal export Excel Invoice: " + (err?.message || "Error"));
  }
}
