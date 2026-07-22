import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Download } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAllBatches } from "@/features/batches";
import { formatBatchRange } from "@/lib/batchRange";
import { usePermissions } from "@/hooks/usePermissions";

const ALL_YEARS = "all";

export default function BatchesPage() {
  const { data: batches, isLoading } = useAllBatches();
  const [selectedYear, setSelectedYear] = useState(ALL_YEARS);
  const { isAdmin } = usePermissions();

  const years = useMemo(
    () => [...new Set((batches ?? []).map((b) => b.year))].sort((a, b) => b - a),
    [batches]
  );

  const filtered = selectedYear === ALL_YEARS ? batches : batches?.filter((b) => String(b.year) === selectedYear);

  const exportHref =
    selectedYear === ALL_YEARS ? "/api/exports/universities" : `/api/exports/universities?year=${selectedYear}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Admission Batches</h1>
          <p className="text-sm text-slate-500">
            {selectedYear === ALL_YEARS
              ? "All admission batches across universities."
              : `Universities onboarded for the ${formatBatchRange(Number(selectedYear))} batch.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Batch" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_YEARS}>All Batches</SelectItem>
              {years.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {formatBatchRange(y)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {isAdmin && (
            <a href={exportHref}>
              <Button variant="outline" size="sm">
                <Download className="size-3.5" /> Download Backup
              </Button>
            </a>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <p className="py-12 text-center text-sm text-slate-400">Loading batches…</p>
          ) : filtered?.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>University</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell>
                      <Link
                        to={`/universities/${b.universityId}?batch=${b.year}`}
                        className="font-medium text-slate-800 hover:text-[var(--color-primary)]"
                      >
                        {b.universityName}
                      </Link>
                    </TableCell>
                    <TableCell>{formatBatchRange(b.year)}</TableCell>
                    <TableCell>
                      <Badge variant={b.isActive ? "success" : "neutral"}>{b.isActive ? "Active" : "Inactive"}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-12 text-center text-sm text-slate-400">
              {selectedYear === ALL_YEARS
                ? "No admission batches yet."
                : `No universities onboarded for ${formatBatchRange(Number(selectedYear))}.`}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
