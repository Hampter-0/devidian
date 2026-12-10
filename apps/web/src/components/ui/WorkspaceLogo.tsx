import { cn } from "../../lib/cn.js";

interface WorkspaceLogoProps {
  logoUrl?: string | null;
  size: number;
  className?: string;
}

// Falls back to the Devidian mark when the workspace has no logo of its own.
export function WorkspaceLogo({ logoUrl, size, className }: WorkspaceLogoProps) {
  return (
    <img
      src={logoUrl ?? "/favicon.svg"}
      alt=""
      width={size}
      height={size}
      className={cn("shrink-0 rounded-md object-contain", className)}
      style={{ width: size, height: size }}
    />
  );
}
