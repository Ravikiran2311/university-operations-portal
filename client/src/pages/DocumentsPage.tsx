import { useState } from "react";
import { Link } from "react-router-dom";
import { Building2, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useUniversities } from "@/features/universities";

export default function DocumentsPage() {
  const [search, setSearch] = useState("");
  const { data: universities, isLoading } = useUniversities({ search: search || undefined });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Documents</h1>
        <p className="text-sm text-slate-500">Select a university to browse its document repository.</p>
      </div>

      <div className="relative w-full max-w-xs">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <Input className="pl-8" placeholder="Search universities..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {isLoading ? (
        <p className="py-12 text-center text-sm text-slate-400">Loading…</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {universities?.map((u) => (
            <Link key={u.id} to={`/universities/${u.id}?tab=documents`}>
              <Card className="transition-shadow hover:shadow-md">
                <CardContent className="flex items-center gap-3 p-4">
                  <div className="flex size-10 items-center justify-center rounded-lg bg-blue-50">
                    <Building2 className="size-4.5 text-[var(--color-primary)]" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.state}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
