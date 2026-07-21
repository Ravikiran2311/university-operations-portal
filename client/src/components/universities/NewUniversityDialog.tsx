import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { universityInputSchema, type UniversityInput } from "@shared/validation";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLookup, useProgramManagers } from "@/features/settings";
import { useCreateUniversity } from "@/features/universities";
import { apiSend } from "@/lib/api";
import { formatBatchRange, getBatchStartYearOptions } from "@/lib/batchRange";
import { useToast } from "@/hooks/useToast";

const NO_BATCH = "none";

export function NewUniversityDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { data: states } = useLookup("states");
  const { data: types } = useLookup("university-types");
  const { data: managers } = useProgramManagers();
  const createUniversity = useCreateUniversity();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [batchStartYear, setBatchStartYear] = useState(String(new Date().getFullYear()));

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<UniversityInput>({
    resolver: zodResolver(universityInputSchema),
    defaultValues: { status: "active", galleryUrls: [] },
  });

  async function onSubmit(values: UniversityInput) {
    try {
      const created = await createUniversity.mutateAsync(values);
      if (batchStartYear !== NO_BATCH) {
        await apiSend("POST", "/batches", { year: Number(batchStartYear), universityId: created.id });
      }
      toast({ title: "University created" });
      reset();
      setBatchStartYear(String(new Date().getFullYear()));
      onOpenChange(false);
      navigate(`/universities/${created.id}`);
    } catch (err) {
      toast({ title: "Couldn't create university", description: (err as Error).message, variant: "destructive" });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Add University</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="col-span-1 sm:col-span-2 flex flex-col gap-1.5">
            <Label htmlFor="name">University Name</Label>
            <Input id="name" {...register("name")} />
            {errors.name && <p className="text-xs text-red-600">{errors.name.message}</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="code">University Code</Label>
            <Input id="code" {...register("code")} />
            {errors.code && <p className="text-xs text-red-600">{errors.code.message}</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>State</Label>
            <Select value={watch("state")} onValueChange={(v) => setValue("state", v)}>
              <SelectTrigger><SelectValue placeholder="Select state" /></SelectTrigger>
              <SelectContent>
                {states?.map((s) => (
                  <SelectItem key={s.id} value={s.name}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.state && <p className="text-xs text-red-600">{errors.state.message}</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="district">District</Label>
            <Input id="district" {...register("district")} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="location">Location</Label>
            <Input id="location" {...register("location")} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="website">Website</Label>
            <Input id="website" {...register("website")} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>University Type</Label>
            <Select value={watch("universityType") ?? undefined} onValueChange={(v) => setValue("universityType", v)}>
              <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
              <SelectContent>
                {types?.map((t) => (
                  <SelectItem key={t.id} value={t.name}>{t.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Program Manager</Label>
            <Select value={watch("programManagerId") ?? undefined} onValueChange={(v) => setValue("programManagerId", v)}>
              <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
              <SelectContent>
                {managers?.map((m) => (
                  <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Admission Batch</Label>
            <Select value={batchStartYear} onValueChange={setBatchStartYear}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_BATCH}>No batch yet</SelectItem>
                {getBatchStartYearOptions().map((y) => (
                  <SelectItem key={y} value={String(y)}>{formatBatchRange(y)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-1 sm:col-span-2 flex flex-col gap-1.5">
            <Label htmlFor="campusAddress">Campus Address</Label>
            <Input id="campusAddress" {...register("campusAddress")} />
          </div>

          <DialogFooter className="col-span-1 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createUniversity.isPending}>
              {createUniversity.isPending ? "Creating…" : "Create University"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
