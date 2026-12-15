import { Badge } from "../../../components/ui/Badge.js";
import { Button } from "../../../components/ui/Button.js";
import { Card } from "../../../components/ui/Card.js";
import { enableEmailCodes, turnOffTwoFactor } from "../two-factor.api.js";
import { AuthenticatorDialog } from "./AuthenticatorDialog.js";
import { ConfirmWithPasswordDialog } from "./ConfirmWithPasswordDialog.js";
import { NewBackupCodesDialog } from "./NewBackupCodesDialog.js";

interface TwoFactorSettingsProps {
  enabled: boolean;
  authenticator: boolean;
  hasPassword: boolean;
  workspaceName: string;
}

function SetUpAuthenticator({ workspaceName }: { workspaceName: string }) {
  return (
    <AuthenticatorDialog
      issuer={workspaceName}
      trigger={<Button>Set up authenticator app</Button>}
    />
  );
}

function TurnedOff({ workspaceName }: { workspaceName: string }) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-text-muted">
        After your password, also ask for a code. An authenticator app is safest; email codes are
        easier.
      </p>
      <div className="flex flex-wrap gap-2">
        <SetUpAuthenticator workspaceName={workspaceName} />
        <ConfirmWithPasswordDialog
          title="Use email codes"
          description="When you sign in, we email you a code to enter after your password."
          trigger={<Button variant="secondary">Use email codes</Button>}
          submitLabel="Turn on"
          onConfirm={enableEmailCodes}
        />
      </div>
    </div>
  );
}

function TurnedOn({
  authenticator,
  workspaceName,
}: Omit<TwoFactorSettingsProps, "enabled" | "hasPassword">) {
  let method = "Email codes";
  let extra = <SetUpAuthenticator workspaceName={workspaceName} />;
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
      <p className="text-sm text-text-muted">You can always get a code by email instead.</p>
      <div className="flex flex-wrap gap-2">
        {extra}
        <ConfirmWithPasswordDialog
          title="Turn off two-step verification?"
          description="Signing in will only need your password. We'll email you that it was turned off."
          trigger={<Button variant="ghost">Turn off</Button>}
          submitLabel="Turn off"
          variant="danger"
          onConfirm={turnOffTwoFactor}
        />
      </div>
    </div>
  );
}

function Content({ enabled, authenticator, hasPassword, workspaceName }: TwoFactorSettingsProps) {
  if (!hasPassword) {
    return <p className="text-sm text-text-muted">Set a password first.</p>;
  }
  if (!enabled) {
    return <TurnedOff workspaceName={workspaceName} />;
  }
  return <TurnedOn authenticator={authenticator} workspaceName={workspaceName} />;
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
