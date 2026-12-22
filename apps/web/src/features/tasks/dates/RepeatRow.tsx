import type { ReactNode } from "react";

export function RepeatRow({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-7 items-center text-xs font-medium">
      <span className="flex-1">{label}</span>
      {children}
    </div>
  );
}
