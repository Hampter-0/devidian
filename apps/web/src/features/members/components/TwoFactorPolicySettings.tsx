import type { TwoFactorPolicy } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Card } from "../../../components/ui/Card.js";
import { Checkbox } from "../../../components/ui/Checkbox.js";
import { reasonOf } from "../../../lib/api.js";
import { requireTwoFactor } from "../../../lib/two-factor.api.js";

function whoIsLeft(missing: string[]) {
  if (missing.length === 0) {
    return "Everyone who signs in with a password has it.";
  }
  return `Not set up yet: ${new Intl.ListFormat("en").format(missing)}.`;
}

export function TwoFactorPolicySettings({ policy }: { policy: TwoFactorPolicy }) {
  const router = useRouter();
  const [required, setRequired] = useState(policy.required);
  const [failure, setFailure] = useState<string>();
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(undefined);
    setState("saving");
    try {
      await requireTwoFactor(required);
      await router.invalidate();
      setState("saved");
    } catch (caught) {
      setFailure(reasonOf(caught));
      setState("idle");
    }
  }

  return (
    <section className="space-y-3">
      <div>
        <h2 className="font-medium">Two-step verification</h2>
        <p className="text-sm text-text-muted">
          A code after the password, so a stolen password isn't enough.
        </p>
      </div>
      <Card>
        <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
          <Checkbox
            label="Everyone has to use it"
            checked={required}
            onChange={(event) => {
              setRequired(event.currentTarget.checked);
              setState("idle");
            }}
          />
          <p className="text-sm text-text-muted">
            People without it set it up before they can go on, and their API tokens wait until then.
            Accounts that only sign in with GitHub use GitHub's own.
          </p>
          <p className="text-sm">{whoIsLeft(policy.missing)}</p>
          {failure && <Alert>{failure}</Alert>}
          {state === "saved" && <Alert tone="success">Saved.</Alert>}
          <Button type="submit" disabled={state === "saving"}>
            Save
          </Button>
        </form>
      </Card>
    </section>
  );
}
