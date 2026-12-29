import { connectRepositorySchema, type GithubApp, type RepoProvider } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../components/ui/Alert.js";
import { Button } from "../../components/ui/Button.js";
import { Dialog } from "../../components/ui/Dialog.js";
import { FormField } from "../../components/ui/FormField.js";
import { Select } from "../../components/ui/Select.js";
import { useSubmit } from "../../components/ui/use-submit.js";
import { fieldErrors, formValues, type FieldErrors } from "../../lib/form.js";
import { GithubChoice } from "./GithubChoice.js";
import { connectRepository } from "./repositories.api.js";

interface ConnectRepositoryDialogProps {
  projectKey: string;
  app: GithubApp | null;
  isAdmin: boolean;
  onClose: () => void;
}

const PROVIDERS = [
  { value: "github", label: "GitHub" },
  { value: "gitlab", label: "GitLab" },
];

export function ConnectRepositoryDialog(props: ConnectRepositoryDialogProps) {
  const { projectKey, app, isAdmin, onClose } = props;
  const router = useRouter();
  const [provider, setProvider] = useState<RepoProvider>("github");
  const [errors, setErrors] = useState<FieldErrors>({});
  const { pending, failure, submit } = useSubmit(onClose);
  const canConnect = provider === "gitlab" || (isAdmin && app !== null);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = connectRepositorySchema.safeParse(formValues(event.currentTarget));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    await submit(async () => {
      await connectRepository(projectKey, parsed.data);
      await router.invalidate();
    });
  }

  return (
    <Dialog open onOpenChange={onClose} title="Connect a repository">
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <Select
          label="Where is it?"
          name="provider"
          options={PROVIDERS}
          value={provider}
          onChange={(event) => {
            setProvider(event.currentTarget.value as RepoProvider);
          }}
        />
        {provider === "github" && <GithubChoice app={app} isAdmin={isAdmin} />}
        {errors.externalId && <Alert>{errors.externalId}</Alert>}
        {provider === "gitlab" && (
          <>
            <FormField
              label="Address of the project"
              name="url"
              type="url"
              autoComplete="off"
              placeholder="https://gitlab.com/hampter/seeds"
              error={errors.url}
            />
            <FormField
              label="Access token"
              name="token"
              type="password"
              autoComplete="off"
              hint="Make a project access token in GitLab with the role Developer and the scope read_api. With Maintainer and api, changes show up right away."
              error={errors.token}
            />
          </>
        )}
        <p className="text-sm text-text-muted">
          Everyone in this project sees its branches, pull requests and commits here.
        </p>
        {failure && <Alert>{failure}</Alert>}
        <Button type="submit" className="w-full" disabled={pending || !canConnect}>
          Connect
        </Button>
      </form>
    </Dialog>
  );
}
