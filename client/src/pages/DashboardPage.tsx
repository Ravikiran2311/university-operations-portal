import { Link } from "react-router-dom";
import { Building2, Globe2, CalendarRange, FileText, AlertTriangle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useDashboardStats, useRecentUniversities } from "@/features/dashboard";
import { useAuth } from "@/hooks/useAuth";
import { STATUS_VARIANT } from "@/lib/status";

const STAT_CARDS = [
  { key: "totalUniversities", label: "Total Universities", icon: Building2 },
  { key: "totalStates", label: "Total States", icon: Globe2 },
  { key: "totalBatches", label: "Admission Batches", icon: CalendarRange },
  { key: "documentsUploaded", label: "Documents Uploaded", icon: FileText },
  { key: "pendingUpdates", label: "Pending Updates", icon: AlertTriangle },
] as const;

export default function DashboardPage() {
  const { user } = useAuth();
  const { data: stats } = useDashboardStats();
  const { data: recent } = useRecentUniversities();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Welcome back, {user?.name?.split(" ")[0]}</h1>
        <p className="text-sm text-slate-500">Here's what's happening across your universities.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {STAT_CARDS.map((card) => (
          <Card key={card.key}>
            <CardContent className="flex flex-col gap-3 p-5">
              <div className="flex size-9 items-center justify-center rounded-lg bg-blue-50">
                <card.icon className="size-4.5 text-[var(--color-primary)]" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-slate-900">{stats?.[card.key] ?? "—"}</p>
                <p className="text-xs text-slate-500">{card.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recently Updated Universities</h2>
            <Link to="/universities" className="text-xs font-medium text-[var(--color-primary)] hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {recent?.length ? (
              recent.map((u) => (
                <Link
                  key={u.id}
                  to={`/universities/${u.id}`}
                  className="flex items-center justify-between py-3 text-sm hover:bg-slate-50/60"
                >
                  <div>
                    <p className="font-medium text-slate-900">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.state}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={STATUS_VARIANT[u.status]}>{u.status}</Badge>
                    <span className="text-xs text-slate-400">
                      {new Date(u.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </Link>
              ))
            ) : (
              <p className="py-6 text-center text-sm text-slate-400">No universities yet.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
