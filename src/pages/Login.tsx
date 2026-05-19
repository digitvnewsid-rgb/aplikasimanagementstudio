import { useState } from "react";
import { getDB, setDB } from "../store";
import type { User, Role } from "../types";
import { Button, Input, Field, Modal } from "../components/ui";
import { getCompanySettings } from "../lib/brand";

export function LoginPage({ onLogin }: { onLogin: (u: User) => void }) {
  const cs = getCompanySettings();
  const logoSrc = cs.logoBase64 || "/logo-digi.png";
  const [email, setEmail] = useState("superadmin@ops.id");
  const [password, setPassword] = useState("superadmin");
  const [error, setError] = useState("");
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetMsg, setResetMsg] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const db = getDB();
    const u = db.users.find((x) => x.email === email && x.password === password);
    if (!u) { setError("Email atau password salah."); return; }
    if (!u.active) { setError("Akun Anda telah dinonaktifkan. Hubungi Super Admin."); return; }
    setDB((d) => { const user = d.users.find((x) => x.id === u.id); if (user) user.lastLogin = new Date().toISOString(); });
    onLogin(u);
  };

  const handleReset = () => {
    setResetMsg("");
    const db = getDB();
    const u = db.users.find((x) => x.email === resetEmail);
    if (!u) { setResetMsg("Jika email terdaftar, link reset akan dikirim. (Demo: Silakan login menggunakan password default)"); return; }
    setResetMsg(`Akun ditemukan. Password Anda: "${u.password}". Silakan gunakan untuk login.`);
  };

  const fill = (em: string, pw: string) => { setEmail(em); setPassword(pw); setError(""); };

  const demoAccounts: { email: string; password: string; label: string; role: Role; badge: string }[] = [
    { email: "superadmin@ops.id", password: "superadmin", label: "Super Admin", role: "super_admin", badge: "Akses penuh semua modul + manajemen user" },
    { email: "admin@ops.id", password: "admin123", label: "Admin", role: "admin", badge: "Semua modul kecuali manajemen user" },
    { email: "pm@ops.id", password: "pm123", label: "Project Manager", role: "project_manager", badge: "Dashboard, Klien, Proyek, Checkout alat" },
    { email: "finance@ops.id", password: "finance123", label: "Finance", role: "finance", badge: "Dashboard, Invoice, Kas, Payroll, Laporan" },
    { email: "inventory@ops.id", password: "inv123", label: "Inventory Staff", role: "inventory_staff", badge: "Dashboard, Inventaris, Checkout, Pengembalian" },
  ];

  const roleColor: Record<Role, string> = {
    super_admin: "bg-purple-600", admin: "bg-sky-600",
    project_manager: "bg-emerald-600", finance: "bg-amber-600", inventory_staff: "bg-cyan-600",
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50">
      {/* Brand panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white relative overflow-hidden">
        {/* decorative circles */}
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-sky-500/10" />
        <div className="absolute -bottom-16 -left-16 w-64 h-64 rounded-full bg-yellow-400/10" />

        {/* Logo area */}
        <div className="relative z-10">
          <img src={logoSrc} alt={cs.companyShort} className="h-20 object-contain mb-4" />
          <div className="text-lg font-semibold text-white">{cs.companyFull}</div>
          <div className="text-sm text-sky-300 font-medium">| {cs.companyShort}</div>
        </div>

        <div className="relative z-10">
          <h1 className="text-3xl font-bold leading-tight mb-3 text-white">
            {cs.tagline}
          </h1>
          <p className="text-slate-300 max-w-md text-sm leading-relaxed mb-8">
            Sistem manajemen operasional internal — kelola proyek, invoice, payroll, inventaris, dan laporan keuangan dalam satu platform terintegrasi.
          </p>

          <div className="space-y-2 max-w-md">
            {demoAccounts.map((a) => (
              <div key={a.role} className="flex items-center gap-3 bg-white/5 backdrop-blur rounded-lg p-3 border border-white/10">
                <div className={`w-8 h-8 rounded-full ${roleColor[a.role]} grid place-items-center text-xs font-bold`}>{a.label.charAt(0)}</div>
                <div className="flex-1">
                  <div className="text-sm font-medium">{a.label}</div>
                  <div className="text-xs text-slate-400">{a.badge}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-xs text-slate-500 relative z-10">
          © 2026 {cs.companyFull} — Sistem Operasional Internal
        </div>
      </div>

      {/* Login panel */}
      <div className="flex items-center justify-center p-6 bg-white">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden text-center mb-6">
            <img src={logoSrc} alt={cs.companyShort} className="h-14 mx-auto object-contain mb-2" />
            <div className="font-bold text-slate-800">{cs.companyFull}</div>
            <div className="text-xs text-sky-600">{cs.tagline}</div>
          </div>

          <div className="hidden lg:block mb-8">
            <div className="flex items-center gap-3 mb-1">
              <div className="w-1 h-8 bg-sky-500 rounded-full" />
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Selamat Datang</h2>
                <p className="text-sm text-slate-500">Masuk ke sistem operasional {cs.companyShort}</p>
              </div>
            </div>
          </div>

          <h2 className="lg:hidden text-2xl font-bold text-slate-900 mb-1">Masuk ke akun Anda</h2>
          <p className="lg:hidden text-sm text-slate-500 mb-6">Gunakan email & password yang terdaftar.</p>

          <form onSubmit={submit} className="space-y-4">
            <Field label="Email">
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@digistudio.id" autoFocus />
            </Field>
            <Field label="Password">
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••" />
            </Field>
            {error && <div className="text-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{error}</div>}
            <Button type="submit" className="w-full justify-center py-2.5 text-base font-semibold" style={{ background: "linear-gradient(135deg, #29ABE2, #1a8cbf)" }}>
              Masuk
            </Button>
            <div className="text-center">
              <button type="button" onClick={() => setShowReset(true)} className="text-sm text-sky-600 hover:underline">
                Lupa password? Reset di sini
              </button>
            </div>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Akun Demo — Klik untuk Isi Otomatis</div>
            <div className="grid gap-1.5">
              {demoAccounts.map((a) => (
                <button key={a.role} type="button" onClick={() => fill(a.email, a.password)}
                  className="text-left p-2.5 rounded-lg border border-slate-200 hover:border-sky-400 hover:bg-sky-50/50 transition flex items-center gap-2.5">
                  <div className={`w-7 h-7 rounded-full grid place-items-center text-xs font-bold text-white flex-shrink-0 ${roleColor[a.role]}`}>
                    {a.label.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-xs text-slate-800">{a.label}</div>
                    <div className="text-[10px] text-slate-400 truncate">{a.email}</div>
                  </div>
                  <code className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded flex-shrink-0">{a.password}</code>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Reset Password Modal */}
      <Modal open={showReset} onClose={() => { setShowReset(false); setResetMsg(""); setResetEmail(""); }} title="Reset Password">
        <div className="space-y-3">
          <p className="text-sm text-slate-600">Masukkan email terdaftar Anda. Kami akan mengirimkan link untuk mereset password.</p>
          <Field label="Email">
            <Input type="email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} placeholder="nama@digistudio.id" />
          </Field>
          {resetMsg && (
            <div className={`text-sm p-3 rounded-lg border ${resetMsg.includes("ditemukan") ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-slate-50 border-slate-200 text-slate-700"}`}>
              {resetMsg}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => { setShowReset(false); setResetMsg(""); }}>Tutup</Button>
            <Button onClick={handleReset}>Kirim Reset</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
