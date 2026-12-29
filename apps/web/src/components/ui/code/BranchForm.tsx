import { createBranchSchema, type CreatedBranch, type Repository } from "@devidian/shared";
import { useState, type SubmitEvent } from "react";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";
import { Alert } from "../Alert.js";
import { Button } from "../Button.js";
import { FormField } from "../FormField.js";
import { useSubmit } from "../use-submit.js";
import { createBranch } from "./code-accounts.api.js";

interface BranchFormProps {
  repository: Repository;
  name: string;
  onMade: (branch: CreatedBranch) => void;
}

export function BranchForm({ repository, name, onMade }: BranchFormProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const { pending, failure, submit } = useSubmit(() => undefined);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = createBranchSchema.safeParse(formValues(event.currentTarget));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    await submit(async () => {
      onMade(await createBranch(repository, parsed.data));
    });
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <FormField
        label="Name"
        name="name"
        defaultValue={name}
        autoComplete="off"
        spellCheck={false}
        error={errors.name}
        hint="Keep the number of the task in it, so it shows up on the task."
      />
      <FormField
        label="Starts from"
        name="from"
        defaultValue={repository.defaultBranch ?? "main"}
        autoComplete="off"
        spellCheck={false}
        error={errors.from}
      />
      {failure && <Alert>{failure}</Alert>}
      <Button type="submit" className="w-full" disabled={pending}>
        Create branch
      </Button>
    </form>
  );
}
