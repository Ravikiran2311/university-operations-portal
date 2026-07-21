import { useRef, type ChangeEvent } from "react";
import { Download, FileText, Trash2, Upload } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDocuments, useUploadDocument, useDeleteDocument, documentDownloadUrl } from "@/features/documents";
import { usePermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/useToast";

const CATEGORY = "admission_process";

export function AdmissionProcessTab({ universityId }: { universityId: string }) {
  const { canEdit } = usePermissions();
  const { data: documents } = useDocuments(universityId, CATEGORY);
  const upload = useUploadDocument(universityId, CATEGORY);
  const remove = useDeleteDocument(universityId);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await upload.mutateAsync({ file });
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
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Admission Process</h2>
            <p className="text-xs text-slate-500">
              Reference documents (application guides, checklists, process notes) that every role can view here.
            </p>
          </div>
          {canEdit("documents") && (
            <>
              <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileChange} />
              <Button size="sm" onClick={() => fileInputRef.current?.click()} disabled={upload.isPending}>
                <Upload className="size-3.5" /> {upload.isPending ? "Uploading…" : "Upload Document"}
              </Button>
            </>
          )}
        </div>

        {documents?.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Document</TableHead>
                <TableHead>Uploaded</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {documents.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell className="flex items-center gap-2">
                    <FileText className="size-4 text-slate-400" />
                    {doc.name}
                  </TableCell>
                  <TableCell>{new Date(doc.uploadedAt).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <a href={documentDownloadUrl(doc.id)} className="text-slate-400 hover:text-[var(--color-primary)]">
                        <Download className="size-4" />
                      </a>
                      {canEdit("documents") && (
                        <button onClick={() => remove.mutate(doc.id)} className="text-slate-400 hover:text-red-600">
                          <Trash2 className="size-4" />
                        </button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="py-6 text-center text-sm text-slate-400">No admission process documents uploaded yet.</p>
        )}
      </CardContent>
    </Card>
  );
}
