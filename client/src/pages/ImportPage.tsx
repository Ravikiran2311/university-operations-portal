import { Fragment, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Download, FileSpreadsheet, Trash2, Upload } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePreviewImport, useCommitImport, useImportHistory, useDeleteImport } from "@/features/imports";
import { usePermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/useToast";
import type { ImportPreview } from "@/types";

const UNMAPPED = "__unmapped__";

export default function ImportPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const preview = usePreviewImport();
  const commit = useCommitImport();
  const deleteImport = useDeleteImport();
  const { data: history } = useImportHistory();
  const { isSuperAdmin } = usePermissions();
  const { toast } = useToast();

  const [previewData, setPreviewData] = useState<ImportPreview | null>(null);
  const [mapping, setMapping] = useState<Record<string, string | null>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);

  async function handleFile(file: File) {
    try {
      const result = await preview.mutateAsync(file);
      setPreviewData(result);
      setMapping(result.mapping);
    } catch (err) {
      toast({ title: "Couldn't read file", description: (err as Error).message, variant: "destructive" });
    }
  }

  async function handleCommit() {
    if (!previewData) return;
    try {
      const result = await commit.mutateAsync({ importId: previewData.importId, mapping });
      toast({
        title: "Import complete",
        description: `${result.rowsProcessed} rows updated, ${result.rowsFailed} failed.`,
      });
      setPreviewData(null);
      setMapping({});
    } catch (err) {
      toast({ title: "Import failed", description: (err as Error).message, variant: "destructive" });
    }
  }

  async function handleDelete(id: string, fileName: string) {
    if (!confirm(`Remove "${fileName}" from import history? This only deletes the log entry, not any data it already updated.`)) return;
    try {
      await deleteImport.mutateAsync(id);
      toast({ title: "Import record removed" });
    } catch (err) {
      toast({ title: "Couldn't remove import", description: (err as Error).message, variant: "destructive" });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Excel Import</h1>
          <p className="text-sm text-slate-500">
            Upload a spreadsheet of university data — columns are matched automatically and you confirm before anything is saved.
          </p>
        </div>
        <a href="/api/imports/template">
          <Button variant="outline" size="sm">
            <Download className="size-3.5" /> Download Template
          </Button>
        </a>
      </div>

      {!previewData ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <div className="flex size-12 items-center justify-center rounded-xl bg-blue-50">
              <FileSpreadsheet className="size-6 text-[var(--color-primary)]" />
            </div>
            <p className="text-sm text-slate-600">Upload a .xlsx or .xls file to get started</p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
            <Button onClick={() => fileInputRef.current?.click()} disabled={preview.isPending}>
              <Upload className="size-4" /> {preview.isPending ? "Reading file…" : "Choose File"}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Confirm Column Mapping</h2>
                <p className="text-xs text-slate-500">{previewData.totalRows} rows detected. Adjust any column that was matched incorrectly.</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => { setPreviewData(null); setMapping({}); }}>
                  Cancel
                </Button>
                <Button onClick={handleCommit} disabled={commit.isPending}>
                  {commit.isPending ? "Importing…" : "Confirm & Import"}
                </Button>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Column in File</TableHead>
                  <TableHead>Maps To</TableHead>
                  <TableHead>Sample Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {previewData.headers.map((header) => (
                  <TableRow key={header}>
                    <TableCell className="font-medium text-slate-800">{header}</TableCell>
                    <TableCell>
                      <Select
                        value={mapping[header] ?? UNMAPPED}
                        onValueChange={(v) => setMapping((m) => ({ ...m, [header]: v === UNMAPPED ? null : v }))}
                      >
                        <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value={UNMAPPED}>Don't import this column</SelectItem>
                          {previewData.canonicalFields.map((f) => (
                            <SelectItem key={f.key} value={f.key}>{f.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-slate-500">
                      {String(previewData.preview[0]?.[header] ?? "—")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Import History</h2>
          {history?.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead />
                  <TableHead>File</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Processed</TableHead>
                  <TableHead>Failed</TableHead>
                  <TableHead>Date</TableHead>
                  {isSuperAdmin && <TableHead />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((h) => (
                  <Fragment key={h.id}>
                    <TableRow>
                      <TableCell>
                        {h.errorLog.length > 0 && (
                          <button
                            onClick={() => setExpandedId(expandedId === h.id ? null : h.id)}
                            className="text-slate-400 hover:text-slate-600"
                          >
                            {expandedId === h.id ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                          </button>
                        )}
                      </TableCell>
                      <TableCell>{h.fileName}</TableCell>
                      <TableCell>
                        <Badge variant={h.status === "completed" ? "success" : h.status === "failed" ? "danger" : "neutral"}>
                          {h.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{h.rowsProcessed}</TableCell>
                      <TableCell>{h.rowsFailed}</TableCell>
                      <TableCell>{new Date(h.createdAt).toLocaleString()}</TableCell>
                      {isSuperAdmin && (
                        <TableCell>
                          <button
                            onClick={() => handleDelete(h.id, h.fileName)}
                            className="text-slate-400 hover:text-red-600"
                            title="Delete import record"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </TableCell>
                      )}
                    </TableRow>
                    {expandedId === h.id && (
                      <TableRow className="bg-slate-50/60">
                        <TableCell colSpan={isSuperAdmin ? 7 : 6}>
                          <ul className="list-disc space-y-1 pl-5 text-xs text-slate-500">
                            {h.errorLog.map((line, i) => (
                              <li key={i}>{line}</li>
                            ))}
                          </ul>
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-6 text-center text-sm text-slate-400">No imports yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
