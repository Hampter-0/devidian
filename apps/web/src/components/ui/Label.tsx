import type { ComponentProps } from "react";
import { cn } from "../../lib/cn.js";

export function Label({ className, ...props }: ComponentProps<"label">) {
  return <label className={cn("text-sm font-medium text-text/90", className)} {...props} />;
}
