import { useId, type ComponentProps } from "react";
import { cn } from "../../lib/cn.js";
import { Input } from "./Input.js";
import { Label } from "./Label.js";

type FormFieldProps = ComponentProps<"input"> & {
  label: string;
  error?: string;
  hint?: string;
};

export function FormField({ label, error, hint, ...props }: FormFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={message && messageId}
        {...props}
      />
      {message && (
        <p
          id={messageId}
          className={cn("text-sm text-text-muted", error !== undefined && "text-danger")}
        >
          {message}
        </p>
      )}
    </div>
  );
}
