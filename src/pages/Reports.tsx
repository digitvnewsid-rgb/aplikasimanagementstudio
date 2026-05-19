import { useMemo, useState } from "react";
import { useDB } from "../store";
import { Button, Card, EmptyState, Field, Input, PageHeader, Select, Stat, Table } from "../components/ui";
import { buildReportData, type ReportKind } from "../lib/reporting";
import { exportReportExcel, exportReportPdf } from "../lib/export";

const REPORT_LABELS: Record<ReportKind, string> = {
  project: "Project",
  payroll: "Payroll",
  accounting: "Accounting",
  inventory: "Inventory",
};

export function ReportsPage() {
  const db = useDB();
  const [kind, setKind] = useState<ReportKind>("project");
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7));
  const [projectId, setProjectId] = useState("");
  const [employeeId, setEmployeeId] = useState("");

  const data = useMemo(() => buildReportData(db, kind, { period, projectId: projectId || undefined, employeeId: employeeId || undefined }), [db, kind, period, projectId, employeeId]);

  return (
    <div>
      <PageHeader
        title="Laporan & Export"
        subtitle="Filter laporan perusahaan lalu export ke PDF atau Excel untuk kebutuhan manajemen dan investor"
        action={
          <div className="flex gap-2 flex-wrap">
            <Button variant="secondary" onClick={() => exportReportPdf(data)}>Export PDF</Button>
            <Button onClick={() => exportReportExcel(data)}>Export Excel</Button>
          </div>
        }
      />

      <Card className="mb-5">
        <div className="p-4 grid md:grid-cols-4 gap-3">
          <Field label="Jenis Laporan">
            <Select value={kind} onChange={(e) => setKind(e.target.value as ReportKind)}>
              {(Object.entries(REPORT_LABELS) as [ReportKind, string][]).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </Select>
          </Field>
          <Field label="Periode Bulan">
            <Input type="month" value={period} onChange={(e) => setPeriod(e.target.value)} />
          </Field>
          <Field label="Filter Proyek">
            <Select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              <option value="">Semua proyek</option>
              {db.projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
            </Select>
          </Field>
          <Field label="Filter Karyawan">
            <Select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
              <option value="">Semua karyawan</option>
              {db.employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
            </Select>
          </Field>
        </div>
        <div className="px-4 pb-4 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => { setProjectId(""); setEmployeeId(""); }}>Reset Filter</Button>
          <Button onClick={() => exportReportPdf(data)}>Export PDF</Button>
          <Button variant="success" onClick={() => exportReportExcel(data)}>Export Excel</Button>
        </div>
      </Card>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {data.summary.map((item) => (
          <Stat key={item.label} label={item.label} value={String(item.value)} tone="indigo" icon="📈" />
        ))}
      </div>

      <Card>
        <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <div className="font-semibold">{data.title}</div>
            <div className="text-xs text-slate-500 mt-0.5">{data.subtitle}</div>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => exportReportPdf(data)}>Export PDF</Button>
            <Button size="sm" variant="success" onClick={() => exportReportExcel(data)}>Export Excel</Button>
          </div>
        </div>
        {data.rows.length === 0 ? (
          <EmptyState icon="📄" title="Tidak ada data pada filter ini" hint="Ubah periode atau filter proyek/karyawan." />
        ) : (
          <Table headers={data.headers}>
            {data.rows.map((row, index) => (
              <tr key={index} className="hover:bg-slate-50">
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex} className="px-4 py-2.5 text-slate-700 whitespace-nowrap">
                    {typeof cell === "number" ? cell.toLocaleString("id-ID") : String(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </div>
  );
}
