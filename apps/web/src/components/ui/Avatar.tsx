import { Avatar as AvatarPrimitive } from "radix-ui";
import { cn } from "../../lib/cn.js";
import { initials } from "../../lib/initials.js";

const sizes = {
  sm: "size-6 text-[10px]",
  md: "size-8 text-xs",
  lg: "size-12 text-base",
};

export type AvatarSize = keyof typeof sizes;

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: AvatarSize;
  className?: string;
}

export function Avatar({ name, src, size = "md", className }: AvatarProps) {
  return (
    <AvatarPrimitive.Root
      className={cn(
        "inline-flex shrink-0 overflow-hidden rounded-full select-none",
        sizes[size],
        className,
      )}
    >
      {/* The colour sits on the fallback only, so transparent photos show what is behind them. */}
      {src && <AvatarPrimitive.Image src={src} alt={name} className="size-full object-cover" />}
      <AvatarPrimitive.Fallback
        aria-label={name}
        className="flex size-full items-center justify-center bg-obsidian-900 font-semibold text-obsidian-100"
      >
        {initials(name)}
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
}
