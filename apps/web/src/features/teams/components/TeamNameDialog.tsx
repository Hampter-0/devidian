import { teamNameSchema, type Team } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useState, type ReactNode, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { ApiError } from "../../../lib/api.js";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";
import { createTeam, renameTeam } from "../teams.api.js";

interface TeamNameDialogProps {
  team?: Team;
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

function failureMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 409) {
    return "There is already a team with this name.";
  }
  return "Could not save the team. Try again.";
}

function saveTeam(team: Team | undefined, name: string) {
  if (team) {
    return renameTeam(team.id, { name });
  }
  return createTeam({ name });
}

// Creates a team, or renames one when `team` is given.
export function TeamNameDialog({ team, trigger, open, onOpenChange }: TeamNameDialogProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<string>();
  const [pending, setPending] = useState(false);
  const shown = open ?? isOpen;

  function handleOpenChange(next: boolean) {
    setIsOpen(next);
    onOpenChange?.(next);
    setErrors({});
    setFailure(undefined);
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = teamNameSchema.safeParse(formValues(event.currentTarget));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setPending(true);
    try {
      await saveTeam(team, parsed.data.name);
      await router.invalidate();
      handleOpenChange(false);
    } catch (error) {
      setFailure(failureMessage(error));
    }
    setPending(false);
  }

  let title = "New team";
  if (team) {
    title = "Rename team";
  }

  return (
    <Dialog open={shown} onOpenChange={handleOpenChange} title={title} trigger={trigger}>
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <FormField
          label="Team name"
          name="name"
          defaultValue={team?.name}
          placeholder="Backend"
          autoFocus
          error={errors.name}
        />
        {failure && <Alert>{failure}</Alert>}
        <Button type="submit" className="w-full" disabled={pending}>
          Save
        </Button>
      </form>
    </Dialog>
  );
}
