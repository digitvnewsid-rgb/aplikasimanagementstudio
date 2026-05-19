import { useCallback, useEffect, useState } from "react";
import { getCompanySettings, saveCompanySettings, type CompanySettings } from "../lib/brand";
import { Button, Card, Field, Input, PageHeader, Textarea, Badge } from "../components/ui";
import { useDB } from "../store";
import { generatePostgreSQLSchema } from "../lib/generate-sql";
import { generateMySQLSchema } from "../lib/generate-mysql";
import { testMySqlConnection, fetchProjectsFromMySql, type MySqlHealthResult } from "../lib/mysql-api";

export function SettingsPage() {
  const db = useDB();
  const [form, setForm] = useState<CompanySettings>(getCompanySettings());
  const [saved, setSaved] = useState(false);
  const [preview, setPreview] = useState(form.logoBase64 || "");
  const [testingDb, setTestingDb] = useState(false);
  const [dbResult, setDbResult] = useState<MySqlHealthResult | null>(null);
  const [sampleProjects, setSampleProjects] = useState<any[]>([]);

  useEffect(() => { setPreview(form.logoBase64 || ""); }, [form.logoBase64]);

  const handleFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return alert("File harus berupa gambar (PNG/JPG)");
    if (file.size > 2 * 1024 * 1024) return alert("Ukuran file maksimal 2MB");
    const reader = new FileReader();
    reader.onloadend = () => {
      const b64 = reader.result as string;
      setForm((f) => ({ ...f, logoBase64: b64 }));
      setPreview(b64);
    };
    reader.readAsDataURL(file);
  }, []);

  const removeLogo = () => {
    setForm((f) => ({ ...f, logoBase64: "" }));
    setPreview("");
  };

  const save = () => {
    saveCompanySettings(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div>
      <PageHeader title="Pengaturan Perusahaan" subtitle="Identitas, logo, dan data bank — akan tampil di invoice PDF, laporan, dan antarmuka sistem" />

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Logo Upload */}
        <Card className="lg:col-span-1">
          <div className="p-5">
            <h3 className="font-semibold text-sm mb-3">Logo Perusahaan</h3>
            <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl p-4 text-center mb-3">
              {preview ? (
                <img src={preview} alt="Logo" className="max-h-28 mx-auto object-contain mb-2" />
              ) : (
                <div className="py-6">
                  <div className="text-3xl mb-2">🖼️</div>
                  <div className="text-sm text-slate-500">Belum ada logo</div>
                  <div className="text-xs text-slate-400">Upload PNG/JPG, maks 2MB</div>
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <label className="flex-1">
                <input type="file" accept="image/png,image/jpeg,image/jpg,image/webp" className="hidden" onChange={handleFile} />
                <div className="w-full px-3 py-2 text-sm text-center rounded-lg border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer font-medium text-slate-700">
                  {preview ? "Ganti Logo" : "Upload Logo"}
                </div>
              </label>
              {preview && <Button variant="ghost" onClick={removeLogo} className="text-rose-600 text-xs">Hapus</Button>}
            </div>
            <p className="text-[10px] text-slate-400 mt-2">Logo akan muncul di sidebar, halaman login, invoice PDF, dan laporan PDF. Format PNG dengan background transparan disarankan.</p>
          </div>
        </Card>

        {/* Company Identity */}
        <Card className="lg:col-span-2">
          <div className="p-5">
            <h3 className="font-semibold text-sm mb-3">Identitas Perusahaan</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Nama Perusahaan Lengkap">
                <Input value={form.companyFull} onChange={(e) => setForm({ ...form, companyFull: e.target.value })} placeholder="PT. Digi Kreasi Nusantara" />
              </Field>
              <Field label="Nama Singkat / Brand">
                <Input value={form.companyShort} onChange={(e) => setForm({ ...form, companyShort: e.target.value })} placeholder="DIGI Studio" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Tagline / Slogan">
                  <Input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} placeholder="Transformasi Visual Digital" />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Alamat">
                  <Textarea rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Jl. Contoh No. 123, Jakarta Selatan" />
                </Field>
              </div>
              <Field label="Telepon">
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="021-5550123" />
              </Field>
              <Field label="Email">
                <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="info@digistudio.id" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Website">
                  <Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="www.digistudio.id" />
                </Field>
              </div>
            </div>
          </div>
        </Card>

        {/* Bank Info */}
        <Card className="lg:col-span-3">
          <div className="p-5">
            <h3 className="font-semibold text-sm mb-1">Data Rekening Pembayaran</h3>
            <p className="text-xs text-slate-500 mb-3">Informasi ini akan tampil di bagian bawah invoice PDF untuk memudahkan klien melakukan pembayaran.</p>
            <div className="grid sm:grid-cols-3 gap-3">
              <Field label="Nama Bank">
                <Input value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} placeholder="Mandiri" />
              </Field>
              <Field label="Nama Rekening">
                <Input value={form.bankAccount} onChange={(e) => setForm({ ...form, bankAccount: e.target.value })} placeholder="PT Digi Kreasi Interansional" />
              </Field>
              <Field label="Nomor Rekening">
                <Input value={form.bankNumber} onChange={(e) => setForm({ ...form, bankNumber: e.target.value })} placeholder="1640007732011" />
              </Field>
            </div>
          </div>
        </Card>
      </div>

      {/* Preview & Save */}
      <Card className="mt-5">
        <div className="p-5">
          <h3 className="font-semibold text-sm mb-3">Preview Kop Surat Invoice</h3>
          <div className="border border-slate-200 rounded-lg p-6 bg-white max-w-2xl">
            <div className="flex items-start gap-4 mb-4 pb-4 border-b border-slate-200">
              {preview ? (
                <img src={preview} alt="Logo" className="h-14 w-auto object-contain flex-shrink-0" />
              ) : (
                <div className="w-14 h-14 bg-slate-100 rounded grid place-items-center text-slate-400 text-2xl flex-shrink-0">🏢</div>
              )}
              <div>
                <div className="font-bold text-slate-900">{form.companyFull || "Nama Perusahaan"}</div>
                <div className="text-sm text-slate-600">{form.tagline || "Tagline perusahaan"}</div>
                {form.address && <div className="text-xs text-slate-500 mt-1">{form.address}</div>}
                <div className="text-xs text-slate-500">
                  {[form.phone, form.email, form.website].filter(Boolean).join(" • ")}
                </div>
              </div>
            </div>
            <div className="text-sm text-slate-700">
              <div className="font-semibold mb-1">Pembayaran Melalui:</div>
              <div className="text-slate-600">Bank: {form.bankName || "-"}</div>
              <div className="text-slate-600">Nama Rekening: {form.bankAccount || "-"}</div>
              <div className="text-slate-600">No. Rekening: {form.bankNumber || "-"}</div>
            </div>
          </div>
        </div>
      </Card>

      <div className="flex items-center gap-3 mt-5">
        <Button onClick={save}>Simpan Pengaturan</Button>
        {saved && <span className="text-sm text-emerald-600 font-medium">✓ Berhasil disimpan!</span>}
      </div>

      {/* MySQL / Database Connection */}
      <Card className="mt-8 border-sky-200">
        <div className="p-5">
          <h3 className="font-semibold text-sm mb-1">Koneksi Database MySQL (cPanel / phpMyAdmin)</h3>
          <p className="text-xs text-slate-500 mb-4">
            Setelah Anda membuat database di cPanel dan mengisi file <code>public/api/config.php</code>, klik tombol tes di bawah untuk memastikan app berhasil memanggil database.
          </p>

          <div className="flex flex-wrap gap-3 mb-4">
            <Button 
              variant="secondary" 
              onClick={async () => {
                try {
                  setTestingDb(true);
                  const result = await testMySqlConnection();
                  setDbResult(result);
                  try {
                    const projects = await fetchProjectsFromMySql();
                    setSampleProjects(projects.slice(0, 5));
                  } catch {
                    setSampleProjects([]);
                  }
                } catch (err: any) {
                  setDbResult({ ok: false, message: "Koneksi gagal", error: err?.message || "Error" });
                  setSampleProjects([]);
                } finally {
                  setTestingDb(false);
                }
              }}
            >
              {testingDb ? "Testing..." : "🔌 Tes Koneksi MySQL"}
            </Button>

            <Button 
              variant="secondary" 
              onClick={() => {
                const sql = generateMySQLSchema(db);
                const blob = new Blob([sql], { type: "text/sql" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "digi_studio_mysql.sql";
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              ⬇️ Download MySQL / phpMyAdmin SQL
            </Button>

            <Button 
              variant="ghost" 
              onClick={() => {
                const sql = generatePostgreSQLSchema(db);
                const blob = new Blob([sql], { type: "text/sql" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "digi_studio_postgresql.sql";
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              PostgreSQL (opsional)
            </Button>
          </div>

          {dbResult && (
            <div className={`rounded-lg border p-4 mb-4 ${dbResult.ok ? "bg-emerald-50 border-emerald-200" : "bg-rose-50 border-rose-200"}`}>
              <div className="flex items-center gap-2 mb-2">
                <Badge tone={dbResult.ok ? "green" : "red"}>{dbResult.ok ? "TERHUBUNG" : "GAGAL"}</Badge>
                <span className={`text-sm font-medium ${dbResult.ok ? "text-emerald-800" : "text-rose-800"}`}>{dbResult.message}</span>
              </div>
              {dbResult.error && <div className="text-xs text-rose-700 mb-2">Error: {dbResult.error}</div>}
              {dbResult.ok && (
                <div className="text-xs text-slate-600 space-y-1">
                  <div>PHP: {dbResult.php}</div>
                  <div>Driver: {dbResult.driver}</div>
                  <div>Tabel ditemukan: {(dbResult.tables || []).join(", ") || "-"}</div>
                </div>
              )}
            </div>
          )}

          {sampleProjects.length > 0 && (
            <div className="mb-4">
              <div className="text-xs font-semibold text-slate-600 mb-2">Contoh Data Proyek dari MySQL</div>
              <div className="space-y-1">
                {sampleProjects.map((p, i) => (
                  <div key={i} className="text-xs bg-slate-50 border border-slate-200 rounded px-3 py-2 flex justify-between gap-3">
                    <span className="font-medium text-slate-700">{p.name}</span>
                    <span className="text-slate-400 font-mono">{p.code}</span>
                    <span className="text-indigo-700 font-semibold">Rp {Number(p.value || 0).toLocaleString("id-ID")}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs text-slate-700 leading-relaxed">
            <div className="font-semibold mb-2">Cara app memanggil DB MySQL di cPanel:</div>
            <ol className="list-decimal pl-5 space-y-1">
              <li>Buat database & user di cPanel.</li>
              <li>Import file <code>digi_studio_mysql.sql</code> ke phpMyAdmin.</li>
              <li>Edit file <code>public/api/config.php</code> sesuai host, db name, user, password.</li>
              <li>Frontend memanggil endpoint PHP seperti <code>/api/health.php</code> atau <code>/api/projects.php</code>.</li>
              <li>Endpoint PHP itulah yang membaca MySQL, lalu mengembalikan JSON ke React app.</li>
            </ol>
            <div className="mt-3 font-mono bg-white border border-slate-200 rounded p-2 text-[11px] overflow-x-auto">
              fetch('/api/projects.php').then(r =&gt; r.json()).then(console.log)
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
