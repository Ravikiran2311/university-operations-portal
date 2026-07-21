import { Link, NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  CalendarRange,
  FolderOpen,
  Users,
  Settings,
  FileSpreadsheet,
  Server,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useAuth } from "@/hooks/useAuth";

const INFRA_TRACKER_URL = "https://niatinfratracker.replit.app/login";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/universities", label: "Universities", icon: Building2 },
  { to: "/batches", label: "Admission Batches", icon: CalendarRange },
  { to: "/documents", label: "Documents", icon: FolderOpen },
  { to: "/import", label: "Excel Import", icon: FileSpreadsheet, adminOnly: true },
  { to: "/users", label: "User Management", icon: Users, superAdminOnly: true },
  { to: "/settings", label: "Settings", icon: Settings },
  { to: INFRA_TRACKER_URL, label: "Infra", icon: Server, external: true },
];

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth();
  const isAdmin = user?.role === "super_admin" || user?.role === "operations_admin";

  return (
    <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
      {NAV_ITEMS.filter(
        (item) => (!item.superAdminOnly || user?.role === "super_admin") && (!item.adminOnly || isAdmin)
      ).map((item) =>
        item.external ? (
          <a
            key={item.to}
            href={item.to}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100"
          >
            <item.icon className="size-4" />
            {item.label}
            <ExternalLink className="ml-auto size-3.5 text-slate-400" />
          </a>
        ) : (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100",
                isActive && "bg-blue-50 text-[var(--color-primary)] hover:bg-blue-50"
              )
            }
          >
            <item.icon className="size-4" />
            {item.label}
          </NavLink>
        )
      )}
    </nav>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
      <Link to="/" className="flex h-14 shrink-0 items-center gap-2 border-b border-slate-200 px-5">
        <img src="/niat-logo.png" alt="NIAT" className="h-7 w-auto" />
        <span className="text-sm font-semibold text-slate-900">NIAT University Ops</span>
      </Link>
      <SidebarNav />
    </aside>
  );
}
