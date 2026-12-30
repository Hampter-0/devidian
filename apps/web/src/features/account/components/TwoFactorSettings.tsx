import type { TwoFactorStatus } from "@devidian/shared";
import { Badge } from "../../../components/ui/Badge.js";
import { Button } from "../../../components/ui/Button.js";
import { Card } from "../../../components/ui/Card.js";
import { AuthenticatorDialog } from "./AuthenticatorDialog.js";
import { NewBackupCodesDialog } from "./NewBackupCodesDialog.js";
import { TurnOffTwoFactor } from "./TurnOffTwoFactor.js";
import { TwoFactorChoices } from "./TwoFactorChoices.js";

interface TwoFactorSettingsProps {
  enabled: boolean;
  status: TwoFactorStatus;
  hasPassword: boolean;
  workspaceName: string;
}

function TurnedOn({
  status: { authenticator, emailCodes, required },
  workspaceName,
}: Omit<TwoFactorSettingsProps, "enabled" | "hasPassword">) {
  let method = "Email codes";
  let extra = (
    <AuthenticatorDialog
      issuer={workspaceName}
      trigger={<Button>Set up authenticator app</Button>}
    />
  );
  if (authenticator) {
    method = "Authenticator app";
    extra = <NewBackupCodesDialog />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm">
        <Badge tone="success">On</Badge>
        {method}
      </div>
      {authenticator && emailCodes && (
        <p className="text-sm text-text-muted">You can always get a code by email instead.</p>
      )}
      <div className="flex flex-wrap gap-2">
        {extra}
        <TurnOffTwoFactor required={required} />
      </div>
    </div>
  );
}

function Content({ enabled, status, hasPassword, workspaceName }: TwoFactorSettingsProps) {
  if (!hasPassword) {
    return <p className="text-sm text-text-muted">Set a password first.</p>;
  }
  if (!enabled) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-text-muted">
          After your password, also ask for a code. An authenticator app is safest; email codes are
          easier.
        </p>
        <TwoFactorChoices emailCodes={status.emailCodes} workspaceName={workspaceName} />
      </div>
    );
  }
  return <TurnedOn status={status} workspaceName={workspaceName} />;
}

export function TwoFactorSettings(props: TwoFactorSettingsProps) {
  return (
    <section className="mx-6 max-w-2xl space-y-3 md:mx-10">
      <div>
        <h2 className="font-medium">Two-step verification</h2>
        <p className="text-sm text-text-muted">
          Protects signing in with your email and password. GitHub sign-ins use GitHub's own.
        </p>
      </div>
      <Card>
        <Content {...props} />
      </Card>
    </section>
  );
}
