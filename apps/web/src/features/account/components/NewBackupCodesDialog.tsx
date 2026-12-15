import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { newBackupCodes } from "../two-factor.api.js";
import { BackupCodesList } from "./BackupCodesList.js";
import { PasswordStep } from "./PasswordStep.js";

export function NewBackupCodesDialog() {
  const [open, setOpen] = useState(false);
  const [codes, setCodes] = useState<string[]>();

  function changeOpen(next: boolean) {
    setOpen(next);
    setCodes(undefined);
  }

  let step = (
    <PasswordStep
      submitLabel="Make new codes"
      onSubmit={async (password) => {
        setCodes(await newBackupCodes(password));
      }}
    />
  );
  if (codes) {
    step = (
      <BackupCodesList
        codes={codes}
        onDone={() => {
          changeOpen(false);
        }}
      />
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={changeOpen}
      title="New backup codes"
      description="Your old backup codes stop working."
      trigger={<Button variant="secondary">New backup codes</Button>}
    >
      {step}
    </Dialog>
  );
}
