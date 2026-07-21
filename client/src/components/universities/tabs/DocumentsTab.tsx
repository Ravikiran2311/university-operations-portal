import { Fragment, useRef, useState, type ChangeEvent } from "react";
import { Download, FileText, Trash2, Upload } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDocuments, useUploadDocument, useDeleteDocument, documentDownloadUrl } from "@/features/documents";
import { usePermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/useToast";
import type { DocumentItem } from "@/types";

export function DocumentsTab({ universityId, batchId }: { universityId: string; batchId?: string }) {
  const { canEdit } = usePermissions();
  const { data: documents } = useDocuments(universityId);
  const upload = useUploadDocument(universityId);
  const remove = useDeleteDocument(universityId);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [expandedName, setExpandedName] = useState<string | null>(null);

  const grouped = new Map<string, DocumentItem[]>();
  for (const doc of documents ?? []) {
    grouped.set(doc.name, [...(grouped.get(doc.name) ?? []), doc]);
  }
  const latestPerName = [...grouped.entries()].map(([name, versions]) => ({
    name,
    latest: versions.reduce((a, b) => (a.version > b.version ? a : b)),
    versions: versions.sort((a, b) => b.version - a.version),
  }));

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await upload.mutateAsync({ file, batchId });
      toast({ title: "Document uploaded" });
    } catch (err) {
      toast({ title: "Upload failed", description: (err as Error).message, variant: "destructive" });
    } finally {
      e.target.value = "";
    }
  }

  return (
    <Card>
      <CardContent className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Documents</h2>
          {canEdit("documents") && (
            <>
              <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileChange} />
              <Button size="sm" onClick={() => fileInputRef.current?.click()} disabled={upload.isPending}>
                <Upload className="size-3.5" /> {upload.isPending ? "Uploading…" : "Upload"}
              </Button>
            </>
          )}
        </div>

        {latestPerName.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Version</TableHead>
                <TableHead>Uploaded</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {latestPerName.map(({ name, latest, versions }) => (
                <Fragment key={name}>
                  <TableRow>
                    <TableCell className="flex items-center gap-2">
                      <FileText className="size-4 text-slate-400" />
                      {name}
                    </TableCell>
                    <TableCell>
                      <button
                        className="text-[var(--color-primary)] hover:underline disabled:text-slate-400"
                        disabled={versions.length < 2}
                        onClick={() => setExpandedName(expandedName === name ? null : name)}
                      >
                        v{latest.version} {versions.length > 1 && `(${versions.length} versions)`}
                      </button>
                    </TableCell>
                    <TableCell>{new Date(latest.uploadedAt).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <a href={documentDownloadUrl(latest.id)} className="text-slate-400 hover:text-[var(--color-primary)]">
                          <Download className="size-4" />
                        </a>
                        {canEdit("documents") && (
                          <button onClick={() => remove.mutate(latest.id)} className="text-slate-400 hover:text-red-600">
                            <Trash2 className="size-4" />
                          </button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                  {expandedName === name &&
                    versions.slice(1).map((v) => (
                      <TableRow key={v.id} className="bg-slate-50/60 text-xs text-slate-500">
                        <TableCell className="pl-10">{v.name}</TableCell>
                        <TableCell>v{v.version}</TableCell>
                        <TableCell>{new Date(v.uploadedAt).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <a href={documentDownloadUrl(v.id)} className="text-slate-400 hover:text-[var(--color-primary)]">
                            <Download className="size-4" />
                          </a>
                        </TableCell>
                      </TableRow>
                    ))}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="py-6 text-center text-sm text-slate-400">No documents uploaded yet.</p>
        )}
      </CardContent>
    </Card>
  );
}
