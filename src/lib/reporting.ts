import type { DB } from "../store";
import { freelanceCostFor, projectManualExpense, monthlyPayrollTotal, projectPaid } from "../store";

export type ReportKind = "project" | "payroll" | "accounting" | "inventory";

export interface ReportFilters {
  period: string; // YYYY-MM
  projectId?: string;
  employeeId?: string;
}

export interface ReportData {
  kind: ReportKind;
  title: string;
  subtitle: string;
  filename: string;
  headers: string[];
  rows: Array<Array<string | number>>;
  summary: Array<{ label: string; value: string | number }>;
}

const toIDR = (n: number) => `Rp ${Number(n || 0).toLocaleString("id-ID")}`;
const monthLabel = (period: string) => {
  const [y, m] = period.split("-");
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
};
const inPeriod = (period: string, ...dates: (string | undefined)[]) =>
  dates.some((d) => !!d && d.startsWith(period));

export function buildReportData(db: DB, kind: ReportKind, filters: ReportFilters): ReportData {
  const periodLabel = monthLabel(filters.period);
  const selectedProject = filters.projectId ? db.projects.find((p) => p.id === filters.projectId) : null;
  const selectedEmployee = filters.employeeId ? db.employees.find((e) => e.id === filters.employeeId) : null;
  const baseSubtitle = [
    `Periode: ${periodLabel}`,
    selectedProject ? `Proyek: ${selectedProject.name}` : "Semua proyek",
    selectedEmployee ? `Karyawan: ${selectedEmployee.name}` : "Semua karyawan",
  ].join(" • ");

  if (kind === "project") {
    const rows = db.projects
      .filter((p) => !filters.projectId || p.id === filters.projectId)
      .filter((p) => inPeriod(filters.period, p.startDate, p.endDate, p.createdAt))
      .map((p) => {
        const client = db.clients.find((c) => c.id === p.clientId);
        const fc = freelanceCostFor(p.id, db);
        const me = projectManualExpense(p.id, db);
        const actual = fc + me;
        const estMargin = p.value - p.estimatedCost;
        const margin = p.value - actual;
        const paid = projectPaid(p.id, db);
        return [
          p.code,
          p.name,
          client?.name ?? "-",
          p.value,
          p.estimatedCost,
          fc,
          me,
          actual,
          estMargin,
          margin,
          paid,
          p.status,
        ];
      });

    const totalValue = rows.reduce((s, r) => s + Number(r[3]), 0);
    const totalActual = rows.reduce((s, r) => s + Number(r[7]), 0);
    const totalMargin = rows.reduce((s, r) => s + Number(r[9]), 0);

    const totalFreelance = rows.reduce((s, r) => s + Number(r[5]), 0);
    const totalManual = rows.reduce((s, r) => s + Number(r[6]), 0);
    return {
      kind,
      title: "Laporan Project",
      subtitle: baseSubtitle,
      filename: `laporan-project-${filters.period}`,
      headers: ["Kode", "Proyek", "Klien", "Nilai", "Estimasi Biaya", "Biaya Freelance", "Biaya Manual", "Total Biaya", "Estimasi Margin", "Margin Aktual", "Terbayar", "Status"],
      rows,
      summary: [
        { label: "Total Proyek", value: rows.length },
        { label: "Total Nilai", value: toIDR(totalValue) },
        { label: "Total Freelance", value: toIDR(totalFreelance) },
        { label: "Total Biaya Manual", value: toIDR(totalManual) },
        { label: "Total Biaya", value: toIDR(totalActual) },
        { label: "Total Margin", value: toIDR(totalMargin) },
      ],
    };
  }

  if (kind === "payroll") {
    const monthlyRows = db.employees
      .filter((e) => e.type === "monthly")
      .filter((e) => !filters.employeeId || e.id === filters.employeeId)
      .map((e) => {
        const paid = db.cash
          .filter((t) => t.category === "gaji_bulanan" && t.employeeId === e.id && t.date.startsWith(filters.period))
          .reduce((s, t) => s + t.amount, 0);
        return [e.name, "Bulanan", e.position, "Kas Umum", "-", e.rate, paid, e.rate - paid, e.active ? "Aktif" : "Non-aktif"];
      });

    const freelanceRows = db.projects
      .filter((p) => !filters.projectId || p.id === filters.projectId)
      .filter((p) => inPeriod(filters.period, p.startDate, p.endDate, p.createdAt))
      .flatMap((p) =>
        p.assignments.map((a) => {
          const e = db.employees.find((x) => x.id === a.employeeId);
          if (!e || e.type !== "freelance") return null;
          if (filters.employeeId && e.id !== filters.employeeId) return null;
          const total = e.rate * a.qty;
          const paid = db.cash
            .filter((t) => t.category === "gaji_freelance" && t.projectId === p.id && t.employeeId === e.id && t.date.startsWith(filters.period))
            .reduce((s, t) => s + t.amount, 0);
          return [e.name, "Freelance", e.position, p.name, a.qty, e.rate, paid, total - paid, "Biaya Proyek"] as Array<string | number>;
        })
      )
      .filter(Boolean) as Array<Array<string | number>>;

    const rows = [...monthlyRows, ...freelanceRows];
    const totalPaid = rows.reduce((s, r) => s + Number(r[6]), 0);
    const totalPending = rows.reduce((s, r) => s + Number(r[7]), 0);

    return {
      kind,
      title: "Laporan Payroll",
      subtitle: baseSubtitle,
      filename: `laporan-payroll-${filters.period}`,
      headers: ["Karyawan", "Tipe", "Posisi/Referensi", "Proyek / Sumber", "Qty", "Rate", "Dibayar", "Sisa", "Catatan"],
      rows,
      summary: [
        { label: "Payroll Bulanan Aktif", value: toIDR(monthlyPayrollTotal(db)) },
        { label: "Total Dibayar Periode", value: toIDR(totalPaid) },
        { label: "Total Sisa", value: toIDR(totalPending) },
        { label: "Jumlah Baris", value: rows.length },
      ],
    };
  }

  if (kind === "accounting") {
    const rows = db.cash
      .filter((t) => !filters.projectId || t.projectId === filters.projectId)
      .filter((t) => !filters.employeeId || t.employeeId === filters.employeeId)
      .filter((t) => t.date.startsWith(filters.period))
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((t) => {
        const p = t.projectId ? db.projects.find((x) => x.id === t.projectId) : null;
        const e = t.employeeId ? db.employees.find((x) => x.id === t.employeeId) : null;
        const inv = t.invoiceId ? db.invoices.find((x) => x.id === t.invoiceId) : null;
        return [
          t.date,
          t.type === "masuk" ? "Masuk" : "Keluar",
          t.category,
          t.description,
          p?.name ?? "-",
          e?.name ?? "-",
          inv?.number ?? "-",
          t.amount,
        ];
      });

    const totalMasuk = db.cash.filter((t) => t.date.startsWith(filters.period) && t.type === "masuk").reduce((s, t) => s + t.amount, 0);
    const totalKeluar = db.cash.filter((t) => t.date.startsWith(filters.period) && t.type === "keluar").reduce((s, t) => s + t.amount, 0);

    return {
      kind,
      title: "Laporan Accounting",
      subtitle: baseSubtitle,
      filename: `laporan-accounting-${filters.period}`,
      headers: ["Tanggal", "Tipe", "Kategori", "Deskripsi", "Proyek", "Karyawan", "Invoice", "Jumlah"],
      rows,
      summary: [
        { label: "Kas Masuk", value: toIDR(totalMasuk) },
        { label: "Kas Keluar", value: toIDR(totalKeluar) },
        { label: "Netto Periode", value: toIDR(totalMasuk - totalKeluar) },
        { label: "Saldo Kas Saat Ini", value: toIDR(db.cash.reduce((s, t) => s + (t.type === "masuk" ? t.amount : -t.amount), 0)) },
      ],
    };
  }

  const rows = db.inventory
    .filter((item) => {
      if (!filters.projectId) return true;
      return db.checkouts.some((c) => c.projectId === filters.projectId && c.lines.some((l) => l.itemId === item.id));
    })
    .filter((item) => {
      if (!filters.employeeId) return true;
      return db.checkouts.some((c) => c.picEmployeeId === filters.employeeId && c.lines.some((l) => l.itemId === item.id));
    })
    .map((item) => {
      const outQty = Math.max(0, item.qty - item.available);
      const activeProject = db.checkouts.find((c) => c.status !== "selesai" && c.lines.some((l) => l.itemId === item.id));
      const projectName = activeProject ? db.projects.find((p) => p.id === activeProject.projectId)?.name ?? "-" : "-";
      return [item.code, item.name, item.category, item.qty, item.available, outQty, item.condition, item.unitValue, item.unitValue * item.qty, projectName];
    });

  const assetValue = rows.reduce((s, r) => s + Number(r[8]), 0);
  const outCount = rows.reduce((s, r) => s + Number(r[5]), 0);
  const totalUnit = rows.reduce((s, r) => s + Number(r[3]), 0);
  const totalAvailable = rows.reduce((s, r) => s + Number(r[4]), 0);

  return {
    kind,
    title: "Laporan Inventory",
    subtitle: baseSubtitle,
    filename: `laporan-inventory-${filters.period}`,
    headers: ["Kode", "Item", "Kategori", "Total", "Tersedia", "Keluar", "Kondisi", "Nilai/Unit", "Nilai Aset", "Proyek Aktif"],
    rows,
    summary: [
      { label: "Jumlah Item", value: rows.length },
      { label: "Total Unit", value: totalUnit },
      { label: "Unit Tersedia", value: totalAvailable },
      { label: "Nilai Aset", value: toIDR(assetValue) },
      { label: "Unit Sedang Keluar", value: outCount },
    ],
  };
}
