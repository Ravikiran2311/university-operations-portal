import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { universityInputSchema, type UniversityInput } from "@shared/validation";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EditToggleHeader } from "@/components/universities/EditToggleHeader";
import { Field } from "@/components/universities/Field";
import { useUpdateUniversity } from "@/features/universities";
import { useLookup, useProgramManagers } from "@/features/settings";
import { usePermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/useToast";
import type { UniversityDetail } from "@/types";

export function GeneralTab({ university }: { university: UniversityDetail }) {
  const { canEdit } = usePermissions();
  const [isEditing, setIsEditing] = useState(false);
  const updateUniversity = useUpdateUniversity(university.id);
  const { toast } = useToast();
  const { data: states } = useLookup("states");
  const { data: types } = useLookup("university-types");
  const { data: managers } = useProgramManagers();

  const { register, handleSubmit, watch, setValue, reset } = useForm<UniversityInput>({
    resolver: zodResolver(universityInputSchema),
    defaultValues: university,
  });

  function startEdit() {
    reset(university);
    setIsEditing(true);
  }

  async function onSave(values: UniversityInput) {
    try {
      await updateUniversity.mutateAsync(values);
      toast({ title: "General information updated" });
      setIsEditing(false);
    } catch (err) {
      toast({ title: "Update failed", description: (err as Error).message, variant: "destructive" });
    }
  }

  return (
    <Card>
      <CardContent className="p-5">
        <EditToggleHeader
          title="General Information"
          canEdit={canEdit("university")}
          isEditing={isEditing}
          onEdit={startEdit}
          onCancel={() => setIsEditing(false)}
          onSave={handleSubmit(onSave)}
          isSaving={updateUniversity.isPending}
        />

        {!isEditing ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="University Name" value={university.name} />
            <Field label="State" value={university.state} />
            <Field label="District" value={university.district} />
            <Field label="Location" value={university.location} />
            <Field label="Website" value={university.website} />
            <Field label="Campus Address" value={university.campusAddress} />
            <Field label="University Type" value={university.universityType} />
            <Field label="University Code" value={university.code} />
            <Field
              label="Program Manager"
              value={managers?.find((m) => m.id === university.programManagerId)?.name}
            />
            <Field label="University Relations ID" value={university.universityRelationsId} />
          </div>
        ) : (
          <form className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label>University Name</Label>
              <Input {...register("name")} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>State</Label>
              <Select value={watch("state")} onValueChange={(v) => setValue("state", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {states?.map((s) => <SelectItem key={s.id} value={s.name}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>District</Label>
              <Input {...register("district")} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Location</Label>
              <Input {...register("location")} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Website</Label>
              <Input {...register("website")} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Campus Address</Label>
              <Input {...register("campusAddress")} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>University Type</Label>
              <Select value={watch("universityType") ?? undefined} onValueChange={(v) => setValue("universityType", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {types?.map((t) => <SelectItem key={t.id} value={t.name}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>University Code</Label>
              <Input {...register("code")} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Program Manager</Label>
              <Select value={watch("programManagerId") ?? undefined} onValueChange={(v) => setValue("programManagerId", v)}>
                <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                <SelectContent>
                  {managers?.map((m) => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>University Relations ID</Label>
              <Input {...register("universityRelationsId")} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Status</Label>
              <Select value={watch("status")} onValueChange={(v) => setValue("status", v as UniversityInput["status"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
