import { Building2 } from "lucide-react";
import { cn } from "@/lib/cn";

export function UniversityLogo({ logoUrl, size = "sm" }: { logoUrl?: string | null; size?: "sm" | "lg" }) {
  const boxSize = size === "lg" ? "size-14" : "size-11";
  const iconSize = size === "lg" ? "size-6" : "size-5";

  return (
    <div className={cn("flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-blue-50", boxSize)}>
      {logoUrl ? (
        <img src={logoUrl} alt="" className="size-full object-contain p-1" />
      ) : (
        <Building2 className={cn(iconSize, "text-[var(--color-primary)]")} />
      )}
    </div>
  );
}
