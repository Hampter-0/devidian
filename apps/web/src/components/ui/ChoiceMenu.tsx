import { Check, ChevronDown } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useRef } from "react";
import { cn } from "../../lib/cn.js";

export interface Choice<Value> {
  value: Value;
  label: string;
}

interface ChoiceMenuProps<Value> {
  label: string;
  value: Value;
  choices: Choice<Value>[];
  disabled?: boolean;
  className?: string;
  align?: "start" | "center" | "end";
  // Hides the arrow until the pointer is on it.
  quiet?: boolean;
  onChange: (value: Value) => void;
}

// A small button that shows what is picked and lists the other choices; for inside a popover.
export function ChoiceMenu<Value extends string | number>({
  label,
  value,
  choices,
  disabled,
  className,
  align = "end",
  quiet = false,
  onChange,
}: ChoiceMenuProps<Value>) {
  const pickedItem = useRef<HTMLDivElement>(null);
  const picked = choices.find((choice) => choice.value === value);
  return (
    <DropdownMenu.Root
      modal={false}
      onOpenChange={(open) => {
        // Long lists open on the picked one.
        setTimeout(() => {
          if (open) {
            pickedItem.current?.scrollIntoView({ block: "center" });
          }
        });
      }}
    >
      <DropdownMenu.Trigger
        aria-label={`${label}: ${picked?.label ?? ""}`}
        disabled={disabled}
        className={cn(
          "group/choice flex h-7 cursor-pointer items-center gap-1 rounded-md px-2 text-xs font-medium text-text-muted hover:bg-border/70 hover:text-text disabled:pointer-events-none disabled:opacity-50 data-[state=open]:bg-border/70 data-[state=open]:text-text",
          className,
        )}
      >
        {picked?.label}
        <ChevronDown
          className={cn(
            "size-3 shrink-0",
            quiet &&
              "opacity-0 group-hover/choice:opacity-100 group-data-[state=open]/choice:opacity-100",
          )}
        />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align={align}
          sideOffset={4}
          collisionPadding={8}
          className="z-50 max-h-[min(20rem,var(--radix-dropdown-menu-content-available-height))] min-w-36 overflow-y-auto rounded-lg border border-border bg-panel-raised p-1 shadow-xl shadow-black/40"
        >
          <DropdownMenu.RadioGroup
            value={String(value)}
            onValueChange={(next) => {
              const chosen = choices.find((choice) => String(choice.value) === next);
              if (chosen) {
                onChange(chosen.value);
              }
            }}
          >
            {choices.map((choice) => (
              <DropdownMenu.RadioItem
                key={choice.value}
                ref={(element) => {
                  if (choice.value === value) {
                    pickedItem.current = element;
                  }
                }}
                value={String(choice.value)}
                className="flex h-8 cursor-pointer items-center gap-2 rounded-md px-2 text-sm outline-none select-none data-[highlighted]:bg-border/70"
              >
                <span className="size-3.5 shrink-0">
                  <DropdownMenu.ItemIndicator>
                    <Check className="size-3.5" />
                  </DropdownMenu.ItemIndicator>
                </span>
                {choice.label}
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
