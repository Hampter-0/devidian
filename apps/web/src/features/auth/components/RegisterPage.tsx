import { registerSchema, type Registration, type Workspace } from "@devidian/shared";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { CenteredPage } from "../../../components/ui/CenteredPage.js";
import { FormField } from "../../../components/ui/FormField.js";
import { GitHubButton } from "../../../components/ui/GitHubButton.js";
import { OrDivider } from "../../../components/ui/OrDivider.js";
import { reasonOf } from "../../../lib/api.js";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";
import { register } from "../../../lib/registration.api.js";
import { gitHubErrorMessage } from "../github-errors.js";
import { registerWithGitHub } from "../github.api.js";
import { BackToSignIn } from "./BackToSignIn.js";

interface RegisterPageProps {
  workspace: Workspace;
  registration: Registration;
  github: boolean;
  error?: string;
}

const or = new Intl.ListFormat("en", { type: "disjunction" });

function hintFor({ domains }: Registration) {
  if (domains.length === 0) {
    return "We'll send you a link to confirm it.";
  }
  return `Use an address at ${or.format(domains)}. We'll send you a link to confirm it.`;
}

export function RegisterPage({ workspace, registration, github, error }: RegisterPageProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState(gitHubErrorMessage(error));
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string>();

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = registerSchema.safeParse(formValues(event.currentTarget));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setFailure(undefined);
    setPending(true);
    try {
      await register(parsed.data.email);
      setSentTo(parsed.data.email);
    } catch (caught) {
      setFailure(reasonOf(caught));
    }
    setPending(false);
  }

  if (sentTo) {
    return (
      <CenteredPage title="Check your email" logoUrl={workspace.logoUrl}>
        <div className="space-y-5">
          <p className="text-sm text-text-muted">
            We sent a link to <span className="text-text">{sentTo}</span>. Open it to finish
            creating your account.
          </p>
          <BackToSignIn />
        </div>
      </CenteredPage>
    );
  }

  return (
    <CenteredPage
      title={`Join ${workspace.name}`}
      description="Create an account to get started."
      logoUrl={workspace.logoUrl}
    >
      <div className="space-y-5">
        {github && (
          <>
            <GitHubButton start={registerWithGitHub} />
            <OrDivider />
          </>
        )}
        <form className="space-y-5" onSubmit={(event) => void handleSubmit(event)} noValidate>
          <FormField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            autoFocus
            error={errors.email}
            hint={hintFor(registration)}
          />
          {failure && <Alert>{failure}</Alert>}
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            Continue
          </Button>
        </form>
        <BackToSignIn />
      </div>
    </CenteredPage>
  );
}
