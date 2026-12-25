import { useRef, type ReactNode } from "react";
import { Button } from "./Button.js";

interface PickFileButtonProps {
  label: string;
  // Such as ".zip".
  accept: string;
  disabled?: boolean;
  children: ReactNode;
  onPick: (file: File) => void;
}

export function PickFileButton({ label, accept, disabled, children, onPick }: PickFileButtonProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        aria-label={label}
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          const file = event.target.files?.[0];
          // So the same file can be picked again.
          event.target.value = "";
          if (file) {
            onPick(file);
          }
        }}
      />
      <Button
        className="w-full"
        disabled={disabled}
        onClick={() => {
          input.current?.click();
        }}
      >
        {children}
      </Button>
    </>
  );
}
