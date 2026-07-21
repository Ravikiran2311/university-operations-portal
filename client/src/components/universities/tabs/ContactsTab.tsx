import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { contactsInputSchema, type ContactsInput } from "@shared/validation";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EditToggleHeader } from "@/components/universities/EditToggleHeader";
import { Field } from "@/components/universities/Field";
import { useUpdateContacts } from "@/features/universities";
import { usePermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/useToast";
import type { UniversityDetail } from "@/types";

const GROUPS: {
  title: string;
  nameField: keyof ContactsInput;
  emailField: keyof ContactsInput;
  phoneField: keyof ContactsInput;
}[] = [
  { title: "University SPOC", nameField: "spocName", emailField: "spocEmail", phoneField: "spocPhone" },
  { title: "Operations Contact", nameField: "opsContactName", emailField: "opsContactEmail", phoneField: "opsContactPhone" },
  { title: "Academic Contact", nameField: "academicContactName", emailField: "academicContactEmail", phoneField: "academicContactPhone" },
  { title: "Finance Contact", nameField: "financeContactName", emailField: "financeContactEmail", phoneField: "financeContactPhone" },
];

export function ContactsTab({ university }: { university: UniversityDetail }) {
  const { canEdit } = usePermissions();
  const [isEditing, setIsEditing] = useState(false);
  const updateContacts = useUpdateContacts(university.id);
  const { toast } = useToast();
  const contacts = university.contacts;

  const { register, handleSubmit, reset } = useForm<ContactsInput>({
    resolver: zodResolver(contactsInputSchema),
    defaultValues: contacts ?? {},
  });

  async function onSave(values: ContactsInput) {
    try {
      await updateContacts.mutateAsync(values);
      toast({ title: "Contacts updated" });
      setIsEditing(false);
    } catch (err) {
      toast({ title: "Update failed", description: (err as Error).message, variant: "destructive" });
    }
  }

  return (
    <Card>
      <CardContent className="p-5">
        <EditToggleHeader
          title="Contacts"
          canEdit={canEdit("contacts")}
          isEditing={isEditing}
          onEdit={() => {
            reset(contacts ?? {});
            setIsEditing(true);
          }}
          onCancel={() => setIsEditing(false)}
          onSave={handleSubmit(onSave)}
          isSaving={updateContacts.isPending}
        />

        <div className="flex flex-col gap-6">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{group.title}</p>
              {!isEditing ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Field label="Name" value={contacts?.[group.nameField]} />
                  <Field label="Email" value={contacts?.[group.emailField]} />
                  <Field label="Phone" value={contacts?.[group.phoneField]} />
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="flex flex-col gap-1.5">
                    <Label>Name</Label>
                    <Input {...register(group.nameField)} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label>Email</Label>
                    <Input {...register(group.emailField)} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label>Phone</Label>
                    <Input {...register(group.phoneField)} />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
