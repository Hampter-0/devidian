import type { Repository, Section } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import type { SubmitEvent } from "react";
import { Alert } from "../../components/ui/Alert.js";
import { Button } from "../../components/ui/Button.js";
import { Checkbox } from "../../components/ui/Checkbox.js";
import { Dialog } from "../../components/ui/Dialog.js";
import { Select } from "../../components/ui/Select.js";
import { useSubmit } from "../../components/ui/use-submit.js";
import { formValues } from "../../lib/form.js";
import { updateRepository } from "./repositories.api.js";
import { chosenSection, sectionChoices } from "./repository-choices.js";

interface RepositoryRulesDialogProps {
  projectKey: string;
  repository: Repository;
  sections: Section[];
  onClose: () => void;
}

export function RepositoryRulesDialog(props: RepositoryRulesDialogProps) {
  const { projectKey, repository, sections, onClose } = props;
  const router = useRouter();
  const { pending, failure, submit } = useSubmit(onClose);
  const options = sectionChoices(sections);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = formValues(event.currentTarget);
    await submit(async () => {
      await updateRepository(projectKey, repository.id, {
        startedSectionId: chosenSection(values.started),
        openedSectionId: chosenSection(values.opened),
        mergedSectionId: chosenSection(values.merged),
        completesTasks: values.completes === "on",
      });
      await router.invalidate();
    });
  }

  return (
    <Dialog
      open
      onOpenChange={onClose}
      title="Move tasks along"
      description={`For tasks named in a branch or pull request, such as ${projectKey}-42-login.`}
    >
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
        <Select
          label="When there is a branch"
          name="started"
          options={options}
          defaultValue={repository.startedSectionId ?? ""}
        />
        <Select
          label="When a pull request opens"
          name="opened"
          options={options}
          defaultValue={repository.openedSectionId ?? ""}
        />
        <Select
          label="When its last pull request is merged"
          name="merged"
          options={options}
          defaultValue={repository.mergedSectionId ?? ""}
        />
        <Checkbox
          label="Complete the task when it is merged"
          name="completes"
          defaultChecked={repository.completesTasks}
        />
        {failure && <Alert>{failure}</Alert>}
        <Button type="submit" className="w-full" disabled={pending}>
          Save
        </Button>
      </form>
    </Dialog>
  );
}
