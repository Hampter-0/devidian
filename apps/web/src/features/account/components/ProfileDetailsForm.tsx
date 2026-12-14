import { updateProfileSchema, type SessionUser } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { FormField } from "../../../components/ui/FormField.js";
import { Select } from "../../../components/ui/Select.js";
import { fieldErrors, type FieldErrors } from "../../../lib/form.js";
import { updateProfile } from "../account.api.js";
import { timezoneOptions } from "../timezones.js";

type Status = "idle" | "pending" | "saved" | "failed";

// An empty choice means "follow the browser".
function readForm(form: HTMLFormElement) {
  const data = new FormData(form);
  const chosen = data.get("timezone");
  let timezone: string | null = null;
  if (typeof chosen === "string" && chosen !== "") {
    timezone = chosen;
  }
  return { name: data.get("name"), timezone };
}

export function ProfileDetailsForm({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>("idle");

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = updateProfileSchema.safeParse(readForm(event.currentTarget));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setStatus("pending");
    try {
      await updateProfile(parsed.data);
      await router.invalidate();
      setStatus("saved");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <FormField label="Name" name="name" defaultValue={user.name} error={errors.name} />
      <Select
        label="Time zone"
        name="timezone"
        options={timezoneOptions()}
        defaultValue={user.timezone ?? ""}
        hint="Used for due dates, reminders and meeting times."
      />
      {status === "failed" && <Alert>Could not save your profile. Try again.</Alert>}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={status === "pending"}>
          Save
        </Button>
        {status === "saved" && <p className="text-sm text-text-muted">Saved</p>}
      </div>
    </form>
  );
}
