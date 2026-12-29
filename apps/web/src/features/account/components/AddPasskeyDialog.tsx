import { useRouter } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { ApiError } from "../../../lib/api.js";
import { formValues } from "../../../lib/form.js";
import { passkeyProblem } from "../../../lib/passkey-problem.js";
import { addPasskey } from "../passkeys.api.js";
import { SignInAgain } from "./SignInAgain.js";

export function AddPasskeyDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [isOld, setIsOld] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(formValues(event.currentTarget).name).trim();
    setPending(true);
    setProblem(undefined);
    try {
      await addPasskey(name || "Passkey");
      await router.invalidate();
      onClose();
    } catch (error) {
      setIsOld(error instanceof ApiError && error.code === "SESSION_NOT_FRESH");
      setProblem(passkeyProblem(error));
      setPending(false);
    }
  }

  return (
    <Dialog open onOpenChange={onClose} title="Add a passkey">
      {isOld && <SignInAgain />}
      {!isOld && (
        <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
          <FormField
            label="Name"
            name="name"
            placeholder="My laptop"
            maxLength={80}
            autoComplete="off"
            hint="So you know later which one it is."
          />
          {problem && <Alert>{problem}</Alert>}
          <Button type="submit" className="w-full" disabled={pending}>
            Continue
          </Button>
        </form>
      )}
    </Dialog>
  );
}
