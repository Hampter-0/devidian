import type { ReactNode } from "react";

export function ExportRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-8 items-center justify-between gap-4 text-sm">
      <span>{label}</span>
      {children}
    </div>
  );
}
