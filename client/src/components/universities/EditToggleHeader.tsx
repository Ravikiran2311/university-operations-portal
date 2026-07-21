import { Pencil, X, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EditToggleHeader({
  title,
  canEdit,
  isEditing,
  onEdit,
  onCancel,
  onSave,
  isSaving,
}: {
  title: string;
  canEdit: boolean;
  isEditing: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => void;
  isSaving?: boolean;
}) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      {canEdit &&
        (isEditing ? (
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={onCancel}>
              <X className="size-3.5" /> Cancel
            </Button>
            <Button size="sm" onClick={onSave} disabled={isSaving}>
              <Check className="size-3.5" /> {isSaving ? "Saving…" : "Save"}
            </Button>
          </div>
        ) : (
          <Button size="sm" variant="outline" onClick={onEdit}>
            <Pencil className="size-3.5" /> Edit
          </Button>
        ))}
    </div>
  );
}
