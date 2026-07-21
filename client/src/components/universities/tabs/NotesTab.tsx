import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { noteInputSchema, type NoteInput } from "@shared/validation";
import { Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useNotes, useCreateNote, useDeleteNote } from "@/features/notes";
import { usePermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/useToast";

const TYPE_VARIANT = { internal: "neutral", meeting: "default", remark: "warning" } as const;

export function NotesTab({ universityId }: { universityId: string }) {
  const { canEdit } = usePermissions();
  const { data: notes } = useNotes(universityId);
  const createNote = useCreateNote(universityId);
  const deleteNote = useDeleteNote(universityId);
  const { toast } = useToast();
  const [type, setType] = useState<NoteInput["type"]>("internal");

  const { register, handleSubmit, reset } = useForm<NoteInput>({
    resolver: zodResolver(noteInputSchema),
    defaultValues: { type: "internal" },
  });

  async function onSubmit(values: NoteInput) {
    try {
      await createNote.mutateAsync({ ...values, type });
      reset({ type, content: "" });
      toast({ title: "Note added" });
    } catch (err) {
      toast({ title: "Couldn't add note", description: (err as Error).message, variant: "destructive" });
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {canEdit("notes") && (
        <Card>
          <CardContent className="p-5">
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <Select value={type} onValueChange={(v) => setType(v as NoteInput["type"])}>
                  <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="internal">Internal Note</SelectItem>
                    <SelectItem value="meeting">Meeting Note</SelectItem>
                    <SelectItem value="remark">Remark</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Textarea rows={3} placeholder="Write a note…" {...register("content")} />
              <Button type="submit" className="w-fit" disabled={createNote.isPending}>
                {createNote.isPending ? "Adding…" : "Add Note"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col gap-3">
        {notes?.length ? (
          notes.map((note) => (
            <Card key={note.id}>
              <CardContent className="p-4">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant={TYPE_VARIANT[note.type]}>{note.type}</Badge>
                    <span className="text-xs text-slate-400">
                      {note.authorName ?? "Unknown"} · {new Date(note.createdAt).toLocaleString()}
                    </span>
                  </div>
                  {canEdit("notes") && (
                    <button onClick={() => deleteNote.mutate(note.id)} className="text-slate-400 hover:text-red-600">
                      <Trash2 className="size-3.5" />
                    </button>
                  )}
                </div>
                <p className="whitespace-pre-wrap text-sm text-slate-700">{note.content}</p>
              </CardContent>
            </Card>
          ))
        ) : (
          <p className="py-6 text-center text-sm text-slate-400">No notes yet.</p>
        )}
      </div>
    </div>
  );
}
