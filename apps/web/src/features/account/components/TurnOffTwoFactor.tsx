import { Button } from "../../../components/ui/Button.js";
import { turnOffTwoFactor } from "../two-factor.api.js";
import { ConfirmWithPasswordDialog } from "./ConfirmWithPasswordDialog.js";

// When the workspace requires it, this is how you move to another phone or method.
export function TurnOffTwoFactor({ required }: { required: boolean }) {
  if (required) {
    return (
      <ConfirmWithPasswordDialog
        title="Set up two-step verification again?"
        description="Your current codes stop working. You choose a new way to get them right after this."
        trigger={<Button variant="ghost">Set up again</Button>}
        submitLabel="Start again"
        variant="danger"
        onConfirm={turnOffTwoFactor}
      />
    );
  }
  return (
    <ConfirmWithPasswordDialog
      title="Turn off two-step verification?"
      description="Signing in will only need your password. We'll email you that it was turned off."
      trigger={<Button variant="ghost">Turn off</Button>}
      submitLabel="Turn off"
      variant="danger"
      onConfirm={turnOffTwoFactor}
    />
  );
}
