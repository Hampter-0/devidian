import { createProjectSchema, suggestProjectKey, type Member, type Team } from "@devidian/shared";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState, type ChangeEvent, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { ApiError } from "../../../lib/api.js";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";
import { createProject } from "../projects.api.js";
import { ColorPicker } from "./ColorPicker.js";
import { ProjectAccessFields } from "./ProjectAccessFields.js";

interface NewProjectDialogProps {
  teams: Team[];
  // Everyone except yourself; you are always added.
  people: Member[];
  // When something else than its own button opens it.
  controls?: { open: boolean; onOpenChange: (open: boolean) => void };
}

export function NewProjectDialog({ teams, people, controls }: NewProjectDialogProps) {
  const router = useRouter();
  const navigate = useNavigate();
  const [ownOpen, setOwnOpen] = useState(false);
  const { open, onOpenChange } = controls ?? { open: ownOpen, onOpenChange: setOwnOpen };
  const [key, setKey] = useState("");
  const [keyEdited, setKeyEdited] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);

  function handleOpenChange(next: boolean) {
    onOpenChange(next);
    setKey("");
    setKeyEdited(false);
    setErrors({});
    setFailed(false);
  }

  function handleNameChange(event: ChangeEvent<HTMLInputElement>) {
    if (!keyEdited) {
      setKey(suggestProjectKey(event.target.value));
    }
  }

  function handleKeyChange(event: ChangeEvent<HTMLInputElement>) {
    setKeyEdited(true);
    setKey(event.target.value.toUpperCase());
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = formValues(event.currentTarget, ["teamIds", "memberIds"]);
    const parsed = createProjectSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setPending(true);
    try {
      const project = await createProject(parsed.data);
      handleOpenChange(false);
      await navigate({ to: "/projects/$key", params: { key: project.key } });
      await router.invalidate();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setErrors({ key: "Another project already uses this key." });
      } else {
        setFailed(true);
      }
    }
    setPending(false);
  }

  let example = "KEY";
  if (key) {
    example = key;
  }

  const trigger = !controls && (
    <Button variant="ghost" size="icon" aria-label="New project" className="size-6">
      <Plus />
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange} title="New project" trigger={trigger}>
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <FormField
          label="Project name"
          name="name"
          placeholder="Mobile app"
          autoFocus
          onChange={handleNameChange}
          error={errors.name}
        />
        <FormField
          label="Key"
          name="key"
          value={key}
          onChange={handleKeyChange}
          maxLength={6}
          hint={`Tasks will be numbered ${example}-1, ${example}-2, ...`}
          error={errors.key}
        />
        <ColorPicker />
        <ProjectAccessFields teams={teams} people={people} />
        {failed && <Alert>Could not create the project. Try again.</Alert>}
        <Button type="submit" className="w-full" disabled={pending}>
          Create project
        </Button>
      </form>
    </Dialog>
  );
}
