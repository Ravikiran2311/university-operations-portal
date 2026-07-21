import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";
import type { Role } from "@shared/validation";
import { useAuth } from "@/hooks/useAuth";

export function ProtectedRoute({ children, roles }: { children: ReactNode; roles?: Role[] }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="flex h-svh items-center justify-center text-sm text-slate-400">Loading…</div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;

  return <>{children}</>;
}
