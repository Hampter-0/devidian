import { useRouter } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import type { ButtonVariant } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { PasswordStep } from "./PasswordStep.js";

interface ConfirmWithPasswordDialogProps {
  title: string;
  description: string;
  trigger: ReactNode;
  submitLabel: string;
  variant?: ButtonVariant;
  onConfirm: (password: string) => Promise<void>;
}

// A security change that only needs your password, then refreshes the page data.
export function ConfirmWithPasswordDialog({
  title,
  description,
  trigger,
  submitLabel,
  variant,
  onConfirm,
}: ConfirmWithPasswordDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title={title}
      description={description}
      trigger={trigger}
    >
      <PasswordStep
        submitLabel={submitLabel}
        variant={variant}
        onSubmit={async (password) => {
          await onConfirm(password);
          setOpen(false);
          await router.invalidate();
        }}
      />
    </Dialog>
  );
}
