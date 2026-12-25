import { cn } from "../../../lib/cn.js";

// One corner lets go of the wall: the paper bends there and its shadow lies further away.
export function Paper({ color, selected }: { color: string; selected?: boolean }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      <span className="absolute right-2 bottom-3 h-1/2 w-3/5 origin-bottom-right skew-x-6 rotate-3 bg-black/70 shadow-[0_14px_10px_rgb(0_0_0/0.55)]" />
      <span className="absolute bottom-3 left-1.5 h-1/3 w-1/2 bg-black/50 shadow-[0_8px_8px_rgb(0_0_0/0.4)]" />
      <span
        className={cn(
          "absolute inset-0 rounded-[2px_2px_44px_3px/2px_2px_9px_3px] shadow-[0_1px_3px_rgb(0_0_0/0.35)]",
          selected && "ring-2 ring-obsidian-500 ring-offset-2 ring-offset-bg",
        )}
        style={{
          backgroundColor: color,
          backgroundImage:
            "linear-gradient(180deg, rgb(0 0 0 / 0.07) 0, transparent 16%), linear-gradient(135deg, rgb(255 255 255 / 0.22), transparent 45%, rgb(0 0 0 / 0.07) 88%, rgb(255 255 255 / 0.2))",
        }}
      />
    </span>
  );
}
