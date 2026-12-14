import type { KeyboardEvent, PointerEvent } from "react";
import { clamp, hsvToHex, type Hsv } from "../../lib/color.js";

interface SaturationAreaProps {
  hsv: Hsv;
  onChange: (hsv: Hsv) => void;
}

const STEP = 0.02;

export function SaturationArea({ hsv, onChange }: SaturationAreaProps) {
  function pick(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    onChange({
      ...hsv,
      saturation: clamp((event.clientX - box.left) / box.width),
      value: clamp(1 - (event.clientY - box.top) / box.height),
    });
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    pick(event);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      pick(event);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const moves: Record<string, Partial<Hsv> | undefined> = {
      ArrowLeft: { saturation: clamp(hsv.saturation - STEP) },
      ArrowRight: { saturation: clamp(hsv.saturation + STEP) },
      ArrowUp: { value: clamp(hsv.value + STEP) },
      ArrowDown: { value: clamp(hsv.value - STEP) },
    };
    const move = moves[event.key];
    if (!move) {
      return;
    }
    event.preventDefault();
    onChange({ ...hsv, ...move });
  }

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Saturation and brightness"
      aria-valuetext={hsvToHex(hsv)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onKeyDown={handleKeyDown}
      className="relative h-36 w-full cursor-crosshair touch-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-obsidian-500"
      style={{
        backgroundColor: `hsl(${String(hsv.hue)} 100% 50%)`,
        backgroundImage:
          "linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)",
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute size-3.5 -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.4)]"
        style={{
          left: `${String(hsv.saturation * 100)}%`,
          top: `${String((1 - hsv.value) * 100)}%`,
        }}
      />
    </div>
  );
}
