import type { SubmitEvent } from "react";
import { formValues } from "../../../lib/form.js";
import { Alert } from "../Alert.js";
import { Button } from "../Button.js";
import { FormField } from "../FormField.js";
import { useSubmit } from "../use-submit.js";
import { connectGitlabAccount } from "./code-accounts.api.js";

interface GitlabAccountFormProps {
  repositoryId: string;
  host: string;
  onDone: () => void;
}

export function GitlabAccountForm({ repositoryId, host, onDone }: GitlabAccountFormProps) {
  const { pending, failure, submit } = useSubmit(onDone);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    const { token } = formValues(event.currentTarget);
    await submit(() => connectGitlabAccount(repositoryId, String(token)));
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
      <FormField
        label="Your access token"
        name="token"
        type="password"
        autoComplete="off"
        required
        hint={`It is sent to ${host}. Make a personal access token there with the scope api.`}
      />
      {failure && <Alert>{failure}</Alert>}
      <Button type="submit" disabled={pending}>
        Connect my GitLab account
      </Button>
    </form>
  );
}
