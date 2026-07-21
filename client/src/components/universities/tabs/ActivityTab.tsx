import { Card, CardContent } from "@/components/ui/card";
import { useUniversityActivity } from "@/features/universities";

export function ActivityTab({ universityId }: { universityId: string }) {
  const { data: activity } = useUniversityActivity(universityId);

  return (
    <Card>
      <CardContent className="p-5">
        <h2 className="mb-4 text-sm font-semibold text-slate-900">Activity Timeline</h2>
        {activity?.length ? (
          <ol className="relative flex flex-col gap-5 border-l border-slate-200 pl-5">
            {activity.map((entry) => (
              <li key={entry.id} className="relative">
                <span className="absolute -left-[1.4rem] top-1 size-2 rounded-full bg-[var(--color-primary)]" />
                <p className="text-sm font-medium text-slate-800">{entry.action}</p>
                {entry.field && (
                  <p className="text-xs text-slate-500">
                    {entry.oldValue ?? "—"} → {entry.newValue ?? "—"}
                  </p>
                )}
                <p className="mt-0.5 text-xs text-slate-400">
                  {entry.userName ?? "System"} · {new Date(entry.createdAt).toLocaleString()}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="py-6 text-center text-sm text-slate-400">No activity recorded yet.</p>
        )}
      </CardContent>
    </Card>
  );
}
