import { useState } from "react";
import type { ReactNode } from "react";
import type { Role, User } from "../types";
import { cn } from "../utils/cn";
import { getCompanySettings } from "../lib/brand";

export interface NavItem {
  key: string;
  label: string;
  icon: string;
  roles: Role[];
  group?: string;
}

export const ROLE_THEME: Record<string, { color: string; bg: string; badge: string }> = {
  super_admin: { color: "text-purple-600", bg: "bg-purple-100", badge: "bg-purple-600" },
  admin: { color: "text-indigo-600", bg: "bg-indigo-100", badge: "bg-indigo-600" },
  project_manager: { color: "text-emerald-600", bg: "bg-emerald-100", badge: "bg-emerald-600" },
  finance: { color: "text-amber-600", bg: "bg-amber-100", badge: "bg-amber-600" },
  inventory_staff: { color: "text-cyan-600", bg: "bg-cyan-100", badge: "bg-cyan-600" },
};

// Access control matrix
// super_admin = all access
// admin = all operational except user management
// project_manager = projects + dashboard + clients
// finance = invoices + cash + payroll + reports
// inventory_staff = inventory + checkout + returns + dashboard
export const ROLE_ACCESS: Record<string, string[]> = {
  super_admin: ["users", "reports", "dashboard", "clients", "employees", "projects", "invoices", "cash", "payroll", "inventory", "checkout", "returns", "settings"],
  admin: ["reports", "dashboard", "clients", "employees", "projects", "invoices", "cash", "payroll", "inventory", "checkout", "returns", "settings"],
  project_manager: ["dashboard", "clients", "projects", "checkout", "returns"],
  finance: ["dashboard", "invoices", "cash", "payroll", "reports"],
  inventory_staff: ["dashboard", "inventory", "checkout", "returns"],
};

export const NAV: NavItem[] = [
  { key: "dashboard", label: "Dashboard", icon: "📊", roles: Object.keys(ROLE_ACCESS) as Role[], group: "Utama" },
  { key: "clients", label: "Klien (CRM)", icon: "🤝", roles: ["super_admin", "admin", "project_manager"], group: "Master" },
  { key: "employees", label: "Karyawan", icon: "👥", roles: ["super_admin", "admin"], group: "Master" },
  { key: "users", label: "Pengguna & Akses", icon: "🔐", roles: ["super_admin"], group: "Pengaturan" },
  { key: "inventory", label: "Inventaris", icon: "📦", roles: ["super_admin", "admin", "inventory_staff"], group: "Master" },
  { key: "projects", label: "Proyek", icon: "🎬", roles: ["super_admin", "admin", "project_manager"], group: "Operasional" },
  { key: "checkout", label: "Checkout Alat", icon: "🛒", roles: ["super_admin", "admin", "project_manager", "inventory_staff"], group: "Operasional" },
  { key: "returns", label: "Pengembalian Alat", icon: "↩️", roles: ["super_admin", "admin", "project_manager", "inventory_staff"], group: "Operasional" },
  { key: "invoices", label: "Invoice", icon: "🧾", roles: ["super_admin", "admin", "finance"], group: "Keuangan" },
  { key: "cash", label: "Kas & Transaksi", icon: "💵", roles: ["super_admin", "admin", "finance"], group: "Keuangan" },
  { key: "payroll", label: "Payroll", icon: "💼", roles: ["super_admin", "admin", "finance"], group: "Keuangan" },
  { key: "reports", label: "Laporan", icon: "📈", roles: ["super_admin", "admin", "finance"], group: "Laporan" },
  { key: "settings", label: "Pengaturan", icon: "⚙️", roles: ["super_admin", "admin"], group: "Pengaturan" },
];

// Labels for roles
export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  project_manager: "Project Manager",
  finance: "Finance",
  inventory_staff: "Inventory Staff",
};

export function Layout({
  user, page, onNavigate, onLogout, children,
}: {
  user: User; page: string; onNavigate: (k: string) => void; onLogout: () => void; children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const allowed = NAV.filter((n) => n.roles.includes(user.role));
  const groups = Array.from(new Set(allowed.map((n) => n.group ?? "Lain")));
  const cs = getCompanySettings();
  const logoSrc = cs.logoBase64 || "/logo-digi.png";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Mobile topbar */}
      <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <button onClick={() => setOpen(!open)} className="p-2 -ml-2 text-slate-600">☰</button>
          <img src={logoSrc} alt={cs.companyShort} className="h-7 object-contain" />
          <div className="font-semibold text-sm text-slate-800">{cs.companyShort}</div>
        </div>
        <div className="text-xs text-slate-500">{user.name}</div>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <aside className={cn(
          "fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transform transition-transform lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}>
          <div className="px-4 py-4 border-b border-slate-200">
            <div className="flex items-center gap-2.5">
              <img src={logoSrc} alt={cs.companyShort} className="h-10 w-auto object-contain flex-shrink-0" />
              <div className="min-w-0">
                <div className="font-bold text-sm leading-tight text-slate-900 truncate">{cs.companyShort}</div>
                <div className="text-[9px] text-slate-400 uppercase tracking-wider leading-tight">{cs.tagline}</div>
              </div>
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto py-3 px-3">
            {groups.map((g) => (
              <div key={g} className="mb-3">
                <div className="px-2 mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{g}</div>
                {allowed.filter((n) => (n.group ?? "Lain") === g).map((n) => (
                  <button
                    key={n.key}
                    onClick={() => { onNavigate(n.key); setOpen(false); }}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition mb-0.5",
                      page === n.key
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-slate-600 hover:bg-slate-100"
                    )}
                  >
                    <span className="text-base">{n.icon}</span>
                    <span>{n.label}</span>
                  </button>
                ))}
              </div>
            ))}
          </nav>

          <div className="p-3 border-t border-slate-200">
            <div className="flex items-center gap-3 px-2 py-2 rounded-lg">
              <div className={`w-9 h-9 rounded-full ${ROLE_THEME[user.role]?.bg ?? "bg-indigo-100"} ${ROLE_THEME[user.role]?.color ?? "text-indigo-700"} grid place-items-center font-semibold`}>
                {user.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{user.name}</div>
                <div className="text-xs">
                  <span className={`inline-flex px-1.5 py-0.5 rounded ${ROLE_THEME[user.role]?.bg ?? "bg-slate-100"} ${ROLE_THEME[user.role]?.color ?? "text-slate-600"} font-medium`}>
                    {ROLE_LABELS[user.role]}
                  </span>
                </div>
              </div>
              <button onClick={onLogout} title="Keluar" className="text-slate-400 hover:text-rose-600 p-1.5 text-lg">
                ⏻
              </button>
            </div>
          </div>
        </aside>

        {open && <div className="fixed inset-0 bg-slate-900/50 z-30 lg:hidden" onClick={() => setOpen(false)} />}

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
