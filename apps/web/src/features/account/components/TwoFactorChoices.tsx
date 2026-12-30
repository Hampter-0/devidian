import { Button } from "../../../components/ui/Button.js";
import { enableEmailCodes } from "../two-factor.api.js";
import { AuthenticatorDialog } from "./AuthenticatorDialog.js";
import { ConfirmWithPasswordDialog } from "./ConfirmWithPasswordDialog.js";

interface TwoFactorChoicesProps {
  emailCodes: boolean;
  workspaceName: string;
}

export function TwoFactorChoices({ emailCodes, workspaceName }: TwoFactorChoicesProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <AuthenticatorDialog
        issuer={workspaceName}
        trigger={<Button>Set up authenticator app</Button>}
      />
      {emailCodes && (
        <ConfirmWithPasswordDialog
          title="Use email codes"
          description="When you sign in, we email you a code to enter after your password."
          trigger={<Button variant="secondary">Use email codes</Button>}
          submitLabel="Turn on"
          onConfirm={enableEmailCodes}
        />
      )}
    </div>
  );
}
