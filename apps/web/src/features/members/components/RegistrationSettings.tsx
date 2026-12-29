import { updateRegistrationSchema, type Registration } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Card } from "../../../components/ui/Card.js";
import { Checkbox } from "../../../components/ui/Checkbox.js";
import { FormField } from "../../../components/ui/FormField.js";
import { reasonOf } from "../../../lib/api.js";
import { updateRegistration } from "../../../lib/registration.api.js";

const inList = (text: string) => text.split(/[\s,;]+/).filter(Boolean);

export function RegistrationSettings({ registration }: { registration: Registration }) {
  const router = useRouter();
  const [open, setOpen] = useState(registration.open);
  const [domains, setDomains] = useState(registration.domains.join(", "));
  const [error, setError] = useState<string>();
  const [failure, setFailure] = useState<string>();
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = updateRegistrationSchema.safeParse({ open, domains: inList(domains) });
    setError(parsed.error?.issues[0]?.message);
    setFailure(undefined);
    if (!parsed.success) {
      return;
    }
    setState("saving");
    try {
      await updateRegistration(parsed.data);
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
        <h2 className="font-medium">Registration</h2>
        <p className="text-sm text-text-muted">
          Without it, people only join when you invite or add them.
        </p>
      </div>
      <Card>
        <form
          className="space-y-4"
          onSubmit={(event) => void handleSubmit(event)}
          onChange={() => {
            setState("idle");
          }}
          noValidate
        >
          <Checkbox
            label="People can create an account themselves"
            checked={open}
            onChange={(event) => {
              setOpen(event.currentTarget.checked);
            }}
          />
          {open && (
            <FormField
              label="Only with these email domains"
              name="domains"
              value={domains}
              placeholder="example.com, example.org"
              autoComplete="off"
              spellCheck={false}
              error={error}
              hint="Leave it empty to let in anyone with an email address. They join as a member."
              onChange={(event) => {
                setDomains(event.currentTarget.value);
              }}
            />
          )}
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
