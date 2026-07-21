import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { batchInputSchema, type BatchInput, type SemesterFeeItemInput } from "@shared/validation";
import { Plus, Trash2, Upload, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { EditToggleHeader } from "@/components/universities/EditToggleHeader";
import { Field } from "@/components/universities/Field";
import { useUpdateBatch, useSaveFeeMatrix, usePreviewFeeMatrix } from "@/features/batches";
import { usePermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/useToast";
import { batchToFormValues } from "@/lib/batch";
import type { SemesterFeeItem, UniversityDetail } from "@/types";

type GridRow = { feeComponent: string; amounts: Record<number, number> };

function itemsToGrid(items: SemesterFeeItem[]): { semesters: number[]; rows: GridRow[] } {
  const semesterSet = new Set<number>();
  const byComponent = new Map<string, Record<number, number>>();
  for (const item of items) {
    semesterSet.add(item.semesterNumber);
    const amounts = byComponent.get(item.feeComponent) ?? {};
    amounts[item.semesterNumber] = Number(item.amount);
    byComponent.set(item.feeComponent, amounts);
  }
  const semesters = [...semesterSet].sort((a, b) => a - b);
  const rows = [...byComponent.entries()].map(([feeComponent, amounts]) => ({ feeComponent, amounts }));
  return { semesters, rows };
}

function gridToItems(semesters: number[], rows: GridRow[]): SemesterFeeItemInput[] {
  const items: SemesterFeeItemInput[] = [];
  for (const row of rows) {
    if (!row.feeComponent.trim()) continue;
    for (const semesterNumber of semesters) {
      items.push({
        feeComponent: row.feeComponent.trim(),
        semesterNumber,
        amount: row.amounts[semesterNumber] ?? 0,
      });
    }
  }
  return items;
}

function rowTotal(row: GridRow, semesters: number[]) {
  return semesters.reduce((sum, s) => sum + (row.amounts[s] ?? 0), 0);
}

function semesterTotal(rows: GridRow[], semester: number) {
  return rows.reduce((sum, row) => sum + (row.amounts[semester] ?? 0), 0);
}

function FeeMatrixGrid({
  semesters,
  rows,
  editable,
  onChange,
}: {
  semesters: number[];
  rows: GridRow[];
  editable: boolean;
  onChange?: (semesters: number[], rows: GridRow[]) => void;
}) {
  function updateCell(rowIndex: number, semester: number, value: number) {
    if (!onChange) return;
    const next = rows.map((r, i) => (i === rowIndex ? { ...r, amounts: { ...r.amounts, [semester]: value } } : r));
    onChange(semesters, next);
  }
  function updateLabel(rowIndex: number, label: string) {
    if (!onChange) return;
    onChange(semesters, rows.map((r, i) => (i === rowIndex ? { ...r, feeComponent: label } : r)));
  }
  function removeRow(rowIndex: number) {
    if (!onChange) return;
    onChange(semesters, rows.filter((_, i) => i !== rowIndex));
  }
  function addRow() {
    if (!onChange) return;
    onChange(semesters, [...rows, { feeComponent: "", amounts: {} }]);
  }
  function addSemester() {
    if (!onChange) return;
    const next = semesters.length ? Math.max(...semesters) + 1 : 1;
    onChange([...semesters, next], rows);
  }
  function removeSemester(semester: number) {
    if (!onChange) return;
    onChange(
      semesters.filter((s) => s !== semester),
      rows
    );
  }

  if (!semesters.length && !editable) {
    return <p className="py-6 text-center text-sm text-slate-400">No tuition fee breakdown added yet.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Fee Components</TableHead>
            {semesters.map((s) => (
              <TableHead key={s} className="text-right">
                <div className="flex items-center justify-end gap-1">
                  Semester {s}
                  {editable && (
                    <button onClick={() => removeSemester(s)} className="text-slate-300 hover:text-red-600">
                      <X className="size-3" />
                    </button>
                  )}
                </div>
              </TableHead>
            ))}
            <TableHead className="text-right">Total Fee</TableHead>
            {editable && <TableHead />}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, rowIndex) => (
            <TableRow key={rowIndex}>
              <TableCell>
                {editable ? (
                  <Input
                    value={row.feeComponent}
                    onChange={(e) => updateLabel(rowIndex, e.target.value)}
                    placeholder="Fee component"
                    className="h-8"
                  />
                ) : (
                  row.feeComponent
                )}
              </TableCell>
              {semesters.map((s) => (
                <TableCell key={s} className="text-right">
                  {editable ? (
                    <Input
                      type="number"
                      value={row.amounts[s] ?? 0}
                      onChange={(e) => updateCell(rowIndex, s, Number(e.target.value))}
                      className="h-8 w-28 text-right"
                    />
                  ) : (
                    `₹${(row.amounts[s] ?? 0).toLocaleString("en-IN")}`
                  )}
                </TableCell>
              ))}
              <TableCell className="text-right font-medium">
                ₹{rowTotal(row, semesters).toLocaleString("en-IN")}
              </TableCell>
              {editable && (
                <TableCell>
                  <button onClick={() => removeRow(rowIndex)} className="text-slate-400 hover:text-red-600">
                    <Trash2 className="size-4" />
                  </button>
                </TableCell>
              )}
            </TableRow>
          ))}
          {rows.length > 0 && (
            <TableRow className="bg-amber-50/60 font-semibold">
              <TableCell>Total Fee Payable</TableCell>
              {semesters.map((s) => (
                <TableCell key={s} className="text-right">
                  ₹{semesterTotal(rows, s).toLocaleString("en-IN")}
                </TableCell>
              ))}
              <TableCell className="text-right">
                ₹{rows.reduce((sum, r) => sum + rowTotal(r, semesters), 0).toLocaleString("en-IN")}
              </TableCell>
              {editable && <TableCell />}
            </TableRow>
          )}
        </TableBody>
      </Table>

      {editable && (
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" onClick={addRow}>
            <Plus className="size-3.5" /> Add Component
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={addSemester}>
            <Plus className="size-3.5" /> Add Semester
          </Button>
        </div>
      )}
    </div>
  );
}

function ImportFeeMatrixDialog({
  open,
  onOpenChange,
  onImported,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported: (semesters: number[], rows: GridRow[]) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const preview = usePreviewFeeMatrix();
  const { toast } = useToast();
  const [detected, setDetected] = useState<{ semesters: number[]; rows: GridRow[] } | null>(null);

  useEffect(() => {
    if (!open) {
      setDetected(null);
      preview.reset();
    }
    // preview.reset is stable (from useMutation) and intentionally excluded to avoid re-running on every render
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleFile(file: File) {
    try {
      const result = await preview.mutateAsync(file);
      setDetected({ semesters: result.semesters, rows: result.rows });
    } catch (err) {
      toast({ title: "Couldn't read file", description: (err as Error).message, variant: "destructive" });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Import Fee Breakdown</DialogTitle>
          <DialogDescription>
            Upload a sheet with a fee-components row and Semester 1..N columns — the layout is detected automatically.
          </DialogDescription>
        </DialogHeader>

        {!detected ? (
          <div className="flex flex-col items-center gap-3 py-8">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
            <Button type="button" onClick={() => fileInputRef.current?.click()} disabled={preview.isPending}>
              <Upload className="size-4" /> {preview.isPending ? "Reading file…" : "Choose File"}
            </Button>
            <a href="/api/batches/fee-matrix/template" className="text-xs text-[var(--color-primary)] hover:underline">
              Download a template to see the expected format
            </a>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {detected.rows.length === 0 ? (
              <p className="text-sm text-slate-500">No fee rows detected — try adding rows manually below.</p>
            ) : null}
            <FeeMatrixGrid
              semesters={detected.semesters}
              rows={detected.rows}
              editable
              onChange={(semesters, rows) => setDetected({ semesters, rows })}
            />
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          {detected && (
            <Button type="button" onClick={() => onImported(detected.semesters, detected.rows)}>
              Confirm & Import
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function FeesTab({ university }: { university: UniversityDetail }) {
  const { canEdit } = usePermissions();
  const [isEditingBatch, setIsEditingBatch] = useState(false);
  const [isEditingMatrix, setIsEditingMatrix] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const batch = university.selectedBatch;
  const updateBatch = useUpdateBatch(university.id, batch?.id ?? "");
  const saveMatrix = useSaveFeeMatrix(university.id, batch?.id ?? "");
  const { toast } = useToast();

  const initialGrid = itemsToGrid(university.semesterFeeItems);
  const [matrixDraft, setMatrixDraft] = useState(initialGrid);

  const { register, handleSubmit, reset } = useForm<BatchInput>({
    resolver: zodResolver(batchInputSchema),
    defaultValues: batch ? batchToFormValues(batch) : {},
  });

  if (!batch) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-sm text-slate-500">
          Create an admission batch first to manage fee information.
        </CardContent>
      </Card>
    );
  }

  async function onSaveBatch(values: BatchInput) {
    try {
      await updateBatch.mutateAsync(values);
      toast({ title: "Fee information updated" });
      setIsEditingBatch(false);
    } catch (err) {
      toast({ title: "Update failed", description: (err as Error).message, variant: "destructive" });
    }
  }

  async function saveGrid(semesters: number[], rows: GridRow[]) {
    try {
      await saveMatrix.mutateAsync(gridToItems(semesters, rows));
      toast({ title: "Tuition fee breakdown updated" });
      setIsEditingMatrix(false);
      setImportOpen(false);
    } catch (err) {
      toast({ title: "Couldn't save fee breakdown", description: (err as Error).message, variant: "destructive" });
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardContent className="p-5">
          <EditToggleHeader
            title="Fee Information"
            canEdit={canEdit("batch")}
            isEditing={isEditingBatch}
            onEdit={() => {
              reset(batchToFormValues(batch));
              setIsEditingBatch(true);
            }}
            onCancel={() => setIsEditingBatch(false)}
            onSave={handleSubmit(onSaveBatch)}
            isSaving={updateBatch.isPending}
          />
          {!isEditingBatch ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Total Academic Fees (Tuition+Upskilling)" value={batch.totalAcademicFees} />
              <Field label="Tuition Fee" value={batch.tuitionFee} />
              <Field label="Upskilling Fees" value={batch.upskillingFees} />
              <Field label="First Semester Fees (excl. other fees)" value={batch.firstSemesterFees} />
              <Field label="Registration Fee" value={batch.registrationFee} />
              <Field label="Hostel Fee" value={batch.hostelFee} />
              <Field label="Transportation Fee" value={batch.transportationFee} />
              <Field label="Other Fees" value={batch.otherFees} />
              <div className="col-span-1 sm:col-span-2 lg:col-span-3">
                <Field label="Scholarship Information" value={batch.scholarshipInfo} />
              </div>
              <div className="col-span-1 sm:col-span-2 lg:col-span-3">
                <Field label="Fee Related Remarks" value={batch.feeRelatedRemarks} />
              </div>
            </div>
          ) : (
            <form className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <Label>Total Academic Fees (Tuition+Upskilling)</Label>
                <Input type="number" {...register("totalAcademicFees", { valueAsNumber: true })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Tuition Fee</Label>
                <Input type="number" {...register("tuitionFee", { valueAsNumber: true })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Upskilling Fees</Label>
                <Input type="number" {...register("upskillingFees", { valueAsNumber: true })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>First Semester Fees (excl. other fees)</Label>
                <Input type="number" {...register("firstSemesterFees", { valueAsNumber: true })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Registration Fee</Label>
                <Input type="number" {...register("registrationFee", { valueAsNumber: true })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Hostel Fee</Label>
                <Input type="number" {...register("hostelFee", { valueAsNumber: true })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Transportation Fee</Label>
                <Input type="number" {...register("transportationFee", { valueAsNumber: true })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Other Fees</Label>
                <Input type="number" {...register("otherFees", { valueAsNumber: true })} />
              </div>
              <div className="col-span-1 flex flex-col gap-1.5 sm:col-span-2 lg:col-span-3">
                <Label>Scholarship Information</Label>
                <Input {...register("scholarshipInfo")} />
              </div>
              <div className="col-span-1 flex flex-col gap-1.5 sm:col-span-2 lg:col-span-3">
                <Label>Fee Related Remarks</Label>
                <Input {...register("feeRelatedRemarks")} />
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900">Tuition Fee Breakdown</h2>
            {canEdit("batch") && (
              <div className="flex gap-2">
                {isEditingMatrix ? (
                  <>
                    <Button size="sm" variant="outline" onClick={() => { setMatrixDraft(initialGrid); setIsEditingMatrix(false); }}>
                      Cancel
                    </Button>
                    <Button size="sm" onClick={() => saveGrid(matrixDraft.semesters, matrixDraft.rows)} disabled={saveMatrix.isPending}>
                      {saveMatrix.isPending ? "Saving…" : "Save"}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button size="sm" variant="outline" onClick={() => setImportOpen(true)}>
                      <Upload className="size-3.5" /> Import
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => { setMatrixDraft(initialGrid); setIsEditingMatrix(true); }}>
                      Edit
                    </Button>
                  </>
                )}
              </div>
            )}
          </div>

          <FeeMatrixGrid
            semesters={isEditingMatrix ? matrixDraft.semesters : initialGrid.semesters}
            rows={isEditingMatrix ? matrixDraft.rows : initialGrid.rows}
            editable={isEditingMatrix}
            onChange={(semesters, rows) => setMatrixDraft({ semesters, rows })}
          />
        </CardContent>
      </Card>

      <ImportFeeMatrixDialog open={importOpen} onOpenChange={setImportOpen} onImported={saveGrid} />
    </div>
  );
}
