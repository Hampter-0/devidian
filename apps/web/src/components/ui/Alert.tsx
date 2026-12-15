import type { ReactNode } from "react";
import { cn } from "../../lib/cn.js";

const tones = {
  danger: "border-danger/40 bg-danger/10 text-danger",
  success: "border-success/40 bg-success/10 text-success",
};

interface AlertProps {
  children: ReactNode;
  tone?: keyof typeof tones;
}

export function Alert({ children, tone = "danger" }: AlertProps) {
  let role = "alert";
  if (tone === "success") {
    role = "status";
  }
  return (
    <div role={role} className={cn("rounded-lg border px-3.5 py-2.5 text-sm", tones[tone])}>
      {children}
    </div>
  );
}
