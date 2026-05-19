import { useEffect, useState } from "react";
import type { User } from "./types";
import { LoginPage } from "./pages/Login";
import { Layout, NAV } from "./components/Layout";
import { ClientsPage } from "./pages/Clients";
import { EmployeesPage } from "./pages/Employees";
import { ProjectsPage } from "./pages/Projects";
import { InvoicesPage } from "./pages/Invoices";
import { CashPage } from "./pages/Cash";
import { PayrollPage } from "./pages/Payroll";
import { InventoryPage } from "./pages/Inventory";
import { CheckoutPage } from "./pages/Checkout";
import { ReturnsPage } from "./pages/Returns";
import { ReportsPage } from "./pages/Reports";
import { UsersPage } from "./pages/Users";
import { UserDashboard } from "./pages/UserDashboard";
import { SettingsPage } from "./pages/Settings";

const SESSION_KEY = "opskantor.session.v2";
// Inactivity timeout: 30 minutes
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;
const WARNING_BEFORE = 60_000; // warn 1 minute before

let inactivityTimer: ReturnType<typeof setTimeout> | undefined;

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [page, setPage] = useState("dashboard");
  const [showTimeout, setShowTimeout] = useState(false);

  // Restore session on mount
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        const expires = new Date(data.expiresAt).getTime();
        if (Date.now() < expires) {
          setUser(data.user);
          // Refresh expiry
          data.expiresAt = new Date(Date.now() + SESSION_TIMEOUT_MS).toISOString();
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
        } else {
          sessionStorage.removeItem(SESSION_KEY);
        }
      }
    } catch {}
  }, []);

  // Track user activity to reset inactivity timer
  useEffect(() => {
    if (!user) return;

    const resetTimer = () => {
      if (inactivityTimer) clearTimeout(inactivityTimer);
      setShowTimeout(false);

      // Show warning before logout
      inactivityTimer = setTimeout(() => {
        setShowTimeout(true);
      }, SESSION_TIMEOUT_MS - WARNING_BEFORE);

      // Auto logout after full timeout
      inactivityTimer = setTimeout(() => {
        handleLogout();
      }, SESSION_TIMEOUT_MS);
    };

    const events = ["mousedown", "keydown", "scroll", "touchstart"];
    events.forEach((ev) => window.addEventListener(ev, resetTimer));
    resetTimer();

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
      if (inactivityTimer) clearTimeout(inactivityTimer);
    };

    async function handleLogout() {
      setUser(null);
      sessionStorage.removeItem(SESSION_KEY);
      setShowTimeout(false);
    }
  }, [user]);

  const onLogin = (u: User) => {
    const session = { user: u, expiresAt: new Date(Date.now() + SESSION_TIMEOUT_MS).toISOString() };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    setUser(u);
    setPage("dashboard");
    setShowTimeout(false);
  };

  const onLogout = () => {
    setUser(null);
    sessionStorage.removeItem(SESSION_KEY);
    setShowTimeout(false);
  };

  const extendSession = () => {
    if (user) {
      const session = { user, expiresAt: new Date(Date.now() + SESSION_TIMEOUT_MS).toISOString() };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
    setShowTimeout(false);
  };

  if (!user) return <LoginPage onLogin={onLogin} />;

  // Role-based access gate
  const allowed = NAV.find((n) => n.key === page);
  const visible = allowed && allowed.roles.includes(user.role) ? page : "dashboard";

  return (
    <Layout user={user} page={visible} onNavigate={setPage} onLogout={onLogout}>
      {/* Session timeout modal */}
      {showTimeout && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60">
          <div className="bg-white rounded-xl shadow-2xl p-6 max-w-sm w-full mx-4 text-center">
            <div className="text-4xl mb-3">⏰</div>
            <h3 className="font-semibold text-lg mb-1">Sesi Akan Berakhir</h3>
            <p className="text-sm text-slate-500 mb-4">
              Anda tidak aktif selama 30 menit. Sesi akan segera berakhir.
            </p>
            <div className="flex gap-2 justify-center">
              <button onClick={onLogout}
                className="px-4 py-2 text-sm rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium">
                Logout
              </button>
              <button onClick={extendSession}
                className="px-4 py-2 text-sm rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium">
                Lanjutkan Sesi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Show role-specific dashboard or standard component */}
      {visible === "dashboard" && <UserDashboard user={user} onNavigate={setPage} />}
      {visible === "clients" && <ClientsPage />}
      {visible === "employees" && <EmployeesPage />}
      {visible === "users" && <UsersPage />}
      {visible === "projects" && <ProjectsPage />}
      {visible === "invoices" && <InvoicesPage />}
      {visible === "cash" && <CashPage />}
      {visible === "payroll" && <PayrollPage />}
      {visible === "inventory" && <InventoryPage />}
      {visible === "checkout" && <CheckoutPage />}
      {visible === "returns" && <ReturnsPage />}
      {visible === "reports" && <ReportsPage />}
      {visible === "settings" && <SettingsPage />}
    </Layout>
  );
}
