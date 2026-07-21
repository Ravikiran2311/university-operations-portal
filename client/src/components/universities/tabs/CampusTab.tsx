import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { universityInputSchema, type UniversityInput } from "@shared/validation";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EditToggleHeader } from "@/components/universities/EditToggleHeader";
import { Field, LinkField } from "@/components/universities/Field";
import { useUpdateUniversity } from "@/features/universities";
import { usePermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/useToast";
import type { UniversityDetail } from "@/types";

export function CampusTab({ university }: { university: UniversityDetail }) {
  const { canEdit } = usePermissions();
  const [isEditing, setIsEditing] = useState(false);
  const updateUniversity = useUpdateUniversity(university.id);
  const { toast } = useToast();

  const { register, handleSubmit, reset } = useForm<UniversityInput>({
    resolver: zodResolver(universityInputSchema),
    defaultValues: university,
  });

  async function onSave(values: UniversityInput) {
    try {
      await updateUniversity.mutateAsync(values);
      toast({ title: "Campus information updated" });
      setIsEditing(false);
    } catch (err) {
      toast({ title: "Update failed", description: (err as Error).message, variant: "destructive" });
    }
  }

  return (
    <Card>
      <CardContent className="p-5">
        <EditToggleHeader
          title="Campus Information"
          canEdit={canEdit("campus")}
          isEditing={isEditing}
          onEdit={() => {
            reset(university);
            setIsEditing(true);
          }}
          onCancel={() => setIsEditing(false)}
          onSave={handleSubmit(onSave)}
          isSaving={updateUniversity.isPending}
        />

        {!isEditing ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <LinkField label="Campus Tour Link" value={university.campusTourLink} />
            <LinkField label="Video Byte" value={university.videoByte} />
            <div className="col-span-1 sm:col-span-2">
              <Field label="Infrastructure Notes" value={university.infrastructureNotes} />
            </div>
            <div className="col-span-1 sm:col-span-2">
              <p className="text-xs font-medium text-slate-400">Gallery</p>
              {university.galleryUrls.length ? (
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {university.galleryUrls.map((url) => (
                    <img key={url} src={url} alt="" className="aspect-video rounded-lg object-cover" />
                  ))}
                </div>
              ) : (
                <p className="mt-0.5 text-sm text-slate-800">—</p>
              )}
            </div>
          </div>
        ) : (
          <form className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>Campus Tour Link</Label>
              <Input {...register("campusTourLink")} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Video Byte</Label>
              <Input {...register("videoByte")} />
            </div>
            <div className="col-span-1 sm:col-span-2 flex flex-col gap-1.5">
              <Label>Infrastructure Notes</Label>
              <Textarea rows={3} {...register("infrastructureNotes")} />
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
