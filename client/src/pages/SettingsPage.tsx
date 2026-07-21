import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useLookup, useCreateLookup, useDeleteLookup, type LookupResource } from "@/features/settings";
import { usePermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/useToast";

const SECTIONS: { resource: LookupResource; title: string }[] = [
  { resource: "states", title: "States" },
  { resource: "programs", title: "Programs" },
  { resource: "university-types", title: "University Types" },
];

function LookupSection({ resource, title }: { resource: LookupResource; title: string }) {
  const { data: items } = useLookup(resource);
  const create = useCreateLookup(resource);
  const remove = useDeleteLookup(resource);
  const { canEdit } = usePermissions();
  const { toast } = useToast();
  const [value, setValue] = useState("");

  async function handleAdd() {
    if (!value.trim()) return;
    try {
      await create.mutateAsync(value.trim());
      setValue("");
    } catch (err) {
      toast({ title: "Couldn't add item", description: (err as Error).message, variant: "destructive" });
    }
  }

  return (
    <Card>
      <CardContent className="p-5">
        <h2 className="mb-4 text-sm font-semibold text-slate-900">{title}</h2>
        <div className="flex flex-col gap-2">
          {items?.map((item) => (
            <div key={item.id} className="flex items-center justify-between rounded-md bg-slate-50 px-3 py-2 text-sm">
              <span>{item.name}</span>
              {canEdit("settings") && (
                <button onClick={() => remove.mutate(item.id)} className="text-slate-400 hover:text-red-600">
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </div>
          ))}
          {!items?.length && <p className="text-sm text-slate-400">No items yet.</p>}
        </div>
        {canEdit("settings") && (
          <div className="mt-4 flex gap-2">
            <Input
              placeholder={`Add ${title.toLowerCase().replace(/s$/, "")}`}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            />
            <Button size="sm" onClick={handleAdd} disabled={create.isPending}>
              <Plus className="size-3.5" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500">Manage lookup values used throughout the portal.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {SECTIONS.map((s) => (
          <LookupSection key={s.resource} {...s} />
        ))}
      </div>
    </div>
  );
}
