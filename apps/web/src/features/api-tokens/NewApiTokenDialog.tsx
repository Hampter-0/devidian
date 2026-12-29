import { API_TOKEN_DAYS, createApiTokenSchema } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../components/ui/Alert.js";
import { Button } from "../../components/ui/Button.js";
import { Dialog } from "../../components/ui/Dialog.js";
import { FormField } from "../../components/ui/FormField.js";
import { Select } from "../../components/ui/Select.js";
import { useSubmit } from "../../components/ui/use-submit.js";
import { fieldErrors, formValues, type FieldErrors } from "../../lib/form.js";
import { createApiToken } from "./api-tokens.api.js";

interface NewApiTokenDialogProps {
  onMade: (secret: string) => void;
  onClose: () => void;
}

const FOREVER = "forever";

const accesses = [
  { value: "write", label: "Read and change" },
  { value: "read", label: "Only read" },
];
const times = [
  ...API_TOKEN_DAYS.map((days) => ({ value: String(days), label: `${String(days)} days` })),
  { value: FOREVER, label: "Until you delete it" },
];

function daysFrom(value: unknown) {
  if (value === FOREVER) {
    return null;
  }
  return Number(value);
}

export function NewApiTokenDialog({ onMade, onClose }: NewApiTokenDialogProps) {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const { pending, failure, submit } = useSubmit(onClose);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    const values = formValues(event.currentTarget);
    const parsed = createApiTokenSchema.safeParse({ ...values, days: daysFrom(values.days) });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    await submit(async () => {
      const { secret } = await createApiToken(parsed.data);
      onMade(secret);
      await router.invalidate();
    });
  }

  return (
    <Dialog open onOpenChange={onClose} title="New token">
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <FormField
          label="Name"
          name="name"
          placeholder="Assistant on my laptop"
          autoComplete="off"
          autoFocus
          error={errors.name}
        />
        <Select
          label="What it can do"
          name="access"
          options={accesses}
          hint="It never reaches your account, chats, members or settings of the workspace."
        />
        <Select label="Works for" name="days" options={times} defaultValue="90" />
        {failure && <Alert>{failure}</Alert>}
        <Button type="submit" className="w-full" disabled={pending}>
          Make token
        </Button>
      </form>
    </Dialog>
  );
}
