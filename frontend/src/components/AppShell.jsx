import { NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, Briefcase, LogOut, ScanFace } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/jobs", label: "Job Postings", icon: Briefcase },
];

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen flex bg-surface">
      <aside className="w-64 shrink-0 bg-ink text-white flex flex-col fixed inset-y-0 left-0">
        <div className="flex items-center gap-2.5 px-6 h-16 border-b border-white/10">
          <div className="w-8 h-8 rounded-lg bg-signal flex items-center justify-center">
            <ScanFace className="w-5 h-5 text-ink" />
          </div>
          <span className="font-display font-semibold text-lg tracking-tight">ScreenIQ</span>
        </div>

        <nav className="flex-1 px-3 py-6 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-signal text-ink"
                    : "text-white/70 hover:text-white hover:bg-white/5"
                }`
              }
            >
              <Icon className="w-4.5 h-4.5" size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="px-3 pb-5 pt-3 border-t border-white/10">
          <div className="px-3.5 py-2.5 mb-1">
            <p className="text-sm font-medium truncate">{user?.full_name}</p>
            <p className="text-xs text-white/45 truncate">{user?.company || user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-white/70 hover:text-white hover:bg-white/5 transition-colors"
          >
            <LogOut size={18} />
            Log out
          </button>
        </div>
      </aside>

      <main className="flex-1 ml-64 min-h-screen">{children}</main>
    </div>
  );
}
