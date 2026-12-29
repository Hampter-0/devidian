import type { Repository } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import type { SubmitEvent } from "react";
import { Alert } from "../../components/ui/Alert.js";
import { Button } from "../../components/ui/Button.js";
import { Dialog } from "../../components/ui/Dialog.js";
import { FormField } from "../../components/ui/FormField.js";
import { useSubmit } from "../../components/ui/use-submit.js";
import { formValues } from "../../lib/form.js";
import { updateRepository } from "./repositories.api.js";

interface RepositoryTokenDialogProps {
  projectKey: string;
  repository: Repository;
  onClose: () => void;
}

export function RepositoryTokenDialog(props: RepositoryTokenDialogProps) {
  const { projectKey, repository, onClose } = props;
  const router = useRouter();
  const { pending, failure, submit } = useSubmit(onClose);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const { token } = formValues(event.currentTarget);
    await submit(async () => {
      await updateRepository(projectKey, repository.id, { token: String(token) });
      await router.invalidate();
    });
  }

  return (
    <Dialog open onOpenChange={onClose} title="New access token" description={repository.path}>
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
        <FormField
          label="Access token"
          name="token"
          type="password"
          autoComplete="off"
          required
          autoFocus
          hint="It takes the place of the one there is now."
        />
        {failure && <Alert>{failure}</Alert>}
        <Button type="submit" className="w-full" disabled={pending}>
          Save
        </Button>
      </form>
    </Dialog>
  );
}
