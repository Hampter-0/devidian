import { makeGithubAppSchema } from "@devidian/shared";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../components/ui/Alert.js";
import { Button } from "../../components/ui/Button.js";
import { Dialog } from "../../components/ui/Dialog.js";
import { FormField } from "../../components/ui/FormField.js";
import { GitHubIcon } from "../../components/ui/GitHubIcon.js";
import { useSubmit } from "../../components/ui/use-submit.js";
import { fieldErrors, formValues, type FieldErrors } from "../../lib/form.js";
import { openGithub } from "./open-github.js";
import { makeGithubManifest } from "./repositories.api.js";

export function ConnectGithubDialog({ onClose }: { onClose: () => void }) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const { pending, failure, submit } = useSubmit(() => undefined);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = formValues(event.currentTarget);
    if (values.organization === "") {
      delete values.organization;
    }
    const parsed = makeGithubAppSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    await submit(async () => {
      openGithub(await makeGithubManifest(parsed.data));
    });
  }

  return (
    <Dialog
      open
      onOpenChange={onClose}
      title="Connect GitHub"
      description="GitHub makes an app that belongs to you, and then asks which repositories it can see."
    >
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <FormField
          label="Organisation (optional)"
          name="organization"
          autoComplete="off"
          autoFocus
          placeholder="hampter-inc"
          hint="Leave it empty for repositories on your own account."
          error={errors.organization}
        />
        {failure && <Alert>{failure}</Alert>}
        <Button type="submit" className="w-full" disabled={pending}>
          <GitHubIcon />
          Continue on GitHub
        </Button>
      </form>
    </Dialog>
  );
}
