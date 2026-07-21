import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { batchInputSchema, type BatchInput } from "@shared/validation";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { EditToggleHeader } from "@/components/universities/EditToggleHeader";
import { Field } from "@/components/universities/Field";
import { useCreateBatch, useUpdateBatch } from "@/features/batches";
import { usePermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/useToast";
import { batchToFormValues } from "@/lib/batch";
import type { UniversityDetail } from "@/types";

const EMPTY_BATCH: BatchInput = { year: new Date().getFullYear() };

export function AdmissionTab({ university }: { university: UniversityDetail }) {
  const { canEdit } = usePermissions();
  const [isEditing, setIsEditing] = useState(false);
  const batch = university.selectedBatch;
  const updateBatch = useUpdateBatch(university.id, batch?.id ?? "");
  const createBatch = useCreateBatch(university.id);
  const { toast } = useToast();

  const { register, handleSubmit, reset } = useForm<BatchInput>({
    resolver: zodResolver(batchInputSchema),
    defaultValues: batch ? batchToFormValues(batch) : EMPTY_BATCH,
  });

  function startEdit() {
    reset(batch ? batchToFormValues(batch) : EMPTY_BATCH);
    setIsEditing(true);
  }

  async function onSave(values: BatchInput) {
    try {
      if (batch) {
        await updateBatch.mutateAsync(values);
      } else {
        await createBatch.mutateAsync(values);
      }
      toast({ title: "Admission information updated" });
      setIsEditing(false);
    } catch (err) {
      toast({ title: "Update failed", description: (err as Error).message, variant: "destructive" });
    }
  }

  if (!batch && !isEditing) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
          <p className="text-sm text-slate-500">No admission batch has been created for this university yet.</p>
          {canEdit("batch") && <Button onClick={startEdit}>Create Batch</Button>}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-5">
        <EditToggleHeader
          title="Admission Information"
          canEdit={canEdit("batch")}
          isEditing={isEditing}
          onEdit={startEdit}
          onCancel={() => setIsEditing(false)}
          onSave={handleSubmit(onSave)}
          isSaving={updateBatch.isPending || createBatch.isPending}
        />

        {!isEditing ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Field label="Batch Year" value={batch?.year} />
            <Field label="Total Intake (Min)" value={batch?.intakeMin} />
            <Field label="Total Intake (Max)" value={batch?.intakeMax} />
            <Field label="Admission Status" value={batch?.admissionStatus} />
            <Field label="Eligibility" value={batch?.eligibility} />
            <Field label="Courses" value={batch?.courses} />
            <Field label="Specializations" value={batch?.specializations} />
            <div className="col-span-2 sm:col-span-3">
              <Field label="Application Process" value={batch?.applicationProcess} />
            </div>
          </div>
        ) : (
          <form className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label>Batch Year</Label>
              <Input type="number" {...register("year", { valueAsNumber: true })} disabled={!!batch} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Total Intake (Min)</Label>
              <Input type="number" {...register("intakeMin", { valueAsNumber: true })} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Total Intake (Max)</Label>
              <Input type="number" {...register("intakeMax", { valueAsNumber: true })} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Admission Status</Label>
              <Input {...register("admissionStatus")} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Eligibility</Label>
              <Input {...register("eligibility")} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Courses</Label>
              <Input {...register("courses")} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Specializations</Label>
              <Input {...register("specializations")} />
            </div>
            <div className="col-span-2 flex flex-col gap-1.5 sm:col-span-3">
              <Label>Application Process</Label>
              <Textarea rows={3} {...register("applicationProcess")} />
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
