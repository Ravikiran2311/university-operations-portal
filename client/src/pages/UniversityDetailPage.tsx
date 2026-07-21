import { useState } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import { ArrowLeft, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUniversity, useDeleteUniversity } from "@/features/universities";
import { usePermissions } from "@/hooks/usePermissions";
import { STATUS_LABEL, STATUS_VARIANT } from "@/lib/status";
import { formatBatchRange } from "@/lib/batchRange";
import { useToast } from "@/hooks/useToast";
import { GeneralTab } from "@/components/universities/tabs/GeneralTab";
import { AdmissionTab } from "@/components/universities/tabs/AdmissionTab";
import { AdmissionProcessTab } from "@/components/universities/tabs/AdmissionProcessTab";
import { FeesTab } from "@/components/universities/tabs/FeesTab";
import { CampusTab } from "@/components/universities/tabs/CampusTab";
import { ContactsTab } from "@/components/universities/tabs/ContactsTab";
import { DocumentsTab } from "@/components/universities/tabs/DocumentsTab";
import { NotesTab } from "@/components/universities/tabs/NotesTab";
import { ActivityTab } from "@/components/universities/tabs/ActivityTab";
import { UniversityLogo } from "@/components/universities/UniversityLogo";

export default function UniversityDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const [batchYear, setBatchYear] = useState<number | undefined>(
    searchParams.get("batch") ? Number(searchParams.get("batch")) : undefined
  );
  const { data: university, isLoading } = useUniversity(id, batchYear);
  const deleteUniversity = useDeleteUniversity();
  const { isSuperAdmin } = usePermissions();
  const { toast } = useToast();

  if (isLoading || !university) {
    return <p className="py-12 text-center text-sm text-slate-400">Loading university…</p>;
  }

  const currentYear = batchYear ?? university.selectedBatch?.year;

  async function handleDelete() {
    if (!id) return;
    if (!confirm(`Delete ${university!.name}? This cannot be undone.`)) return;
    await deleteUniversity.mutateAsync(id);
    toast({ title: "University deleted" });
    window.history.back();
  }

  return (
    <div className="flex flex-col gap-6">
      <Link to="/universities" className="flex w-fit items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft className="size-4" /> Back to Universities
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <UniversityLogo logoUrl={university.logoUrl} size="lg" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-slate-900">{university.name}</h1>
              <Badge variant={STATUS_VARIANT[university.status]}>{STATUS_LABEL[university.status]}</Badge>
            </div>
            <p className="text-sm text-slate-500">
              {university.code} · {university.state}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {university.batchYears.length > 0 && (
            <Select
              value={currentYear ? String(currentYear) : undefined}
              onValueChange={(v) => setBatchYear(Number(v))}
            >
              <SelectTrigger className="w-32"><SelectValue placeholder="Batch" /></SelectTrigger>
              <SelectContent>
                {university.batchYears.map((y) => (
                  <SelectItem key={y} value={String(y)}>{formatBatchRange(y)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {isSuperAdmin && (
            <Button variant="outline" size="icon" onClick={handleDelete}>
              <Trash2 className="size-4 text-red-600" />
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue={searchParams.get("tab") ?? "general"}>
        <TabsList className="w-full justify-start sm:w-auto">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="admission">Admission</TabsTrigger>
          <TabsTrigger value="admission-process">Admission Process</TabsTrigger>
          <TabsTrigger value="fees">Fees</TabsTrigger>
          <TabsTrigger value="campus">Campus</TabsTrigger>
          <TabsTrigger value="contacts">Contacts</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="notes">Notes</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="general"><GeneralTab university={university} /></TabsContent>
        <TabsContent value="admission"><AdmissionTab university={university} /></TabsContent>
        <TabsContent value="admission-process"><AdmissionProcessTab universityId={university.id} /></TabsContent>
        <TabsContent value="fees"><FeesTab university={university} /></TabsContent>
        <TabsContent value="campus"><CampusTab university={university} /></TabsContent>
        <TabsContent value="contacts"><ContactsTab university={university} /></TabsContent>
        <TabsContent value="documents"><DocumentsTab universityId={university.id} batchId={university.selectedBatch?.id} /></TabsContent>
        <TabsContent value="notes"><NotesTab universityId={university.id} /></TabsContent>
        <TabsContent value="activity"><ActivityTab universityId={university.id} /></TabsContent>
      </Tabs>
    </div>
  );
}
