import type { FieldOption } from "@devidian/shared";

// An option as a coloured pill, like a label.
export function OptionChip({ option }: { option: FieldOption }) {
  return (
    <span
      className="inline-flex max-w-full items-center truncate rounded-full px-2 py-0.5 text-xs font-medium text-text"
      style={{ backgroundColor: `${option.color}40` }}
    >
      {option.name}
    </span>
  );
}
