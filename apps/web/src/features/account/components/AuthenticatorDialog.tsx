import { useRouter } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Dialog } from "../../../components/ui/Dialog.js";
import { startAuthenticatorSetup, type AuthenticatorSetup } from "../two-factor.api.js";
import { AuthenticatorScanStep } from "./AuthenticatorScanStep.js";
import { BackupCodesList } from "./BackupCodesList.js";
import { PasswordStep } from "./PasswordStep.js";

interface AuthenticatorDialogProps {
  trigger: ReactNode;
  // Shown in the authenticator app next to the code.
  issuer: string;
}

export function AuthenticatorDialog({ trigger, issuer }: AuthenticatorDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [setup, setSetup] = useState<AuthenticatorSetup>();
  const [confirmed, setConfirmed] = useState(false);

  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) {
      setSetup(undefined);
      setConfirmed(false);
    }
  }

  async function finish() {
    changeOpen(false);
    await router.invalidate();
  }

  let step = (
    <PasswordStep
      submitLabel="Continue"
      onSubmit={async (password) => {
        setSetup(await startAuthenticatorSetup(password, issuer));
      }}
    />
  );
  if (setup && !confirmed) {
    step = (
      <AuthenticatorScanStep
        totpURI={setup.totpURI}
        onConfirmed={() => {
          setConfirmed(true);
        }}
      />
    );
  }
  if (setup && confirmed) {
    step = <BackupCodesList codes={setup.backupCodes} onDone={() => void finish()} />;
  }

  return (
    <Dialog
      open={open}
      onOpenChange={changeOpen}
      title="Set up an authenticator app"
      trigger={trigger}
    >
      {step}
    </Dialog>
  );
}
