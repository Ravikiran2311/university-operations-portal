import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, LogOut, UserCircle, Menu } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { SidebarNav } from "@/components/layout/Sidebar";

const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super Admin",
  operations_admin: "Operations Admin",
  program_manager: "Program Manager",
  viewer: "Viewer",
};

export function TopNav() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [navOpen, setNavOpen] = useState(false);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 sm:gap-4 sm:px-5">
      <button
        onClick={() => setNavOpen(true)}
        className="flex shrink-0 items-center justify-center rounded-md p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="size-5" />
      </button>

      <Link to="/" className="flex shrink-0 items-center lg:hidden" aria-label="Go to dashboard">
        <img src="/niat-logo.png" alt="NIAT" className="h-7 w-auto" />
      </Link>

      <div className="relative min-w-0 flex-1 sm:max-w-sm">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <Input
          placeholder="Search universities..."
          className="pl-8"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              const value = (e.target as HTMLInputElement).value.trim();
              navigate(value ? `/universities?search=${encodeURIComponent(value)}` : "/universities");
            }
          }}
        />
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger className="flex shrink-0 items-center gap-2 rounded-full outline-none">
          <div className="flex size-8 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-[var(--color-primary)]">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>
            <div className="text-slate-900">{user?.name}</div>
            <div className="font-normal text-slate-400">{user ? ROLE_LABELS[user.role] : ""}</div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => navigate("/profile")}>
            <UserCircle className="size-4" /> Profile
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => logout()} className="text-red-600">
            <LogOut className="size-4" /> Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Sheet open={navOpen} onOpenChange={setNavOpen}>
        <SheetContent className="p-0">
          <div className="flex h-14 shrink-0 items-center gap-2 border-b border-slate-200 px-5">
            <img src="/niat-logo.png" alt="NIAT" className="h-6 w-auto" />
            <span className="text-sm font-semibold text-slate-900">NIAT University Ops</span>
          </div>
          <SidebarNav onNavigate={() => setNavOpen(false)} />
        </SheetContent>
      </Sheet>
    </header>
  );
}
