import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Building2, Plus, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useUniversities } from "@/features/universities";
import { useLookup, useProgramManagers } from "@/features/settings";
import { usePermissions } from "@/hooks/usePermissions";
import { STATUS_LABEL, STATUS_VARIANT } from "@/lib/status";
import { NewUniversityDialog } from "@/components/universities/NewUniversityDialog";

const ANY = "any";

export default function UniversitiesPage() {
  const [searchParams] = useSearchParams();
  const { canEdit } = usePermissions();
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [state, setState] = useState(ANY);
  const [status, setStatus] = useState(ANY);
  const [managerId, setManagerId] = useState(ANY);
  const [createOpen, setCreateOpen] = useState(false);

  const filters = useMemo(
    () => ({
      search: search || undefined,
      state: state === ANY ? undefined : state,
      status: status === ANY ? undefined : status,
      programManagerId: managerId === ANY ? undefined : managerId,
    }),
    [search, state, status, managerId]
  );

  const { data: universities, isLoading } = useUniversities(filters);
  const { data: states } = useLookup("states");
  const { data: managers } = useProgramManagers();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Universities</h1>
          <p className="text-sm text-slate-500">{universities?.length ?? 0} universities</p>
        </div>
        {canEdit("university") && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" /> Add University
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            className="pl-8"
            placeholder="Search by name or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <Select value={state} onValueChange={setState}>
          <SelectTrigger className="w-40"><SelectValue placeholder="State" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>All States</SelectItem>
            {states?.map((s) => (
              <SelectItem key={s.id} value={s.name}>{s.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>All Statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="onboarding">Onboarding</SelectItem>
          </SelectContent>
        </Select>

        <Select value={managerId} onValueChange={setManagerId}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Manager" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>All Managers</SelectItem>
            {managers?.map((m) => (
              <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <p className="py-12 text-center text-sm text-slate-400">Loading universities…</p>
      ) : universities?.length ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {universities.map((u) => (
            <Link key={u.id} to={`/universities/${u.id}`}>
              <Card className="h-full transition-shadow hover:shadow-md">
                <CardContent className="flex flex-col gap-3 p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50">
                      <Building2 className="size-5 text-[var(--color-primary)]" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.state}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <Badge variant={STATUS_VARIANT[u.status]}>{STATUS_LABEL[u.status]}</Badge>
                    <span>{u.code}</span>
                  </div>
                  <div className="border-t border-slate-100 pt-3 text-xs text-slate-500">
                    Manager: {u.programManagerName ?? "Unassigned"}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <p className="py-12 text-center text-sm text-slate-400">No universities match your filters.</p>
      )}

      <NewUniversityDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
