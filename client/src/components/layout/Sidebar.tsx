import { NavLink } from "react-router-dom";
import { LayoutDashboard, Building2, CalendarRange, FolderOpen, Users, Settings, GraduationCap, FileSpreadsheet } from "lucide-react";
import { cn } from "@/lib/cn";
import { useAuth } from "@/hooks/useAuth";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/universities", label: "Universities", icon: Building2 },
  { to: "/batches", label: "Admission Batches", icon: CalendarRange },
  { to: "/documents", label: "Documents", icon: FolderOpen },
  { to: "/import", label: "Excel Import", icon: FileSpreadsheet, adminOnly: true },
  { to: "/users", label: "User Management", icon: Users, superAdminOnly: true },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const { user } = useAuth();
  const isAdmin = user?.role === "super_admin" || user?.role === "operations_admin";

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
      <div className="flex h-14 items-center gap-2 border-b border-slate-200 px-5">
        <GraduationCap className="size-5 text-[var(--color-primary)]" />
        <span className="text-sm font-semibold text-slate-900">University Ops</span>
      </div>
      <nav className="flex-1 space-y-0.5 p-3">
        {NAV_ITEMS.filter(
          (item) =>
            (!item.superAdminOnly || user?.role === "super_admin") && (!item.adminOnly || isAdmin)
        ).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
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
        ))}
      </nav>
    </aside>
  );
}
