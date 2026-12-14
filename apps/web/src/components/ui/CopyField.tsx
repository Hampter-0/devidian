import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "./Button.js";
import { Input } from "./Input.js";

export function CopyField({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
  }

  let icon = <Copy />;
  if (copied) {
    icon = <Check />;
  }

  return (
    <div className="flex gap-2">
      <Input
        readOnly
        value={value}
        aria-label={label}
        onFocus={(event) => {
          event.currentTarget.select();
        }}
      />
      <Button
        type="button"
        variant="secondary"
        size="icon"
        className="size-11 shrink-0"
        aria-label={`Copy ${label.toLowerCase()}`}
        onClick={() => void copy()}
      >
        {icon}
      </Button>
    </div>
  );
}
