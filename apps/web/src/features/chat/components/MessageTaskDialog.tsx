import {
  messageTaskSchema,
  TASK_TITLE_MAX,
  type ChatMessage,
  type Project,
} from "@devidian/shared";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { Select } from "../../../components/ui/Select.js";
import { parseMarkdown, plainText } from "../../../components/ui/rich-text/markdown.js";
import { formValues } from "../../../lib/form.js";
import { makeTaskOf } from "../chat.api.js";
import { useChat } from "../chat-context.js";

interface MessageTaskDialogProps {
  message: ChatMessage;
  projects: Pick<Project, "key" | "name">[];
  onClose: () => void;
  onMade: () => void;
}

function firstLine({ text, files, poll }: ChatMessage) {
  const line = plainText(parseMarkdown(text))
    .split("\n")
    .map((part) => part.trim())
    .find(Boolean);
  return (line ?? poll?.question ?? files[0]?.name ?? "").slice(0, TASK_TITLE_MAX);
}

export function MessageTaskDialog(props: MessageTaskDialogProps) {
  const { message, projects, onClose, onMade } = props;
  const { room } = useChat();
  const [error, setError] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = messageTaskSchema.safeParse(formValues(event.currentTarget));
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    setBusy(true);
    try {
      await makeTaskOf(message.id, parsed.data);
    } catch {
      setBusy(false);
      setFailed(true);
      return;
    }
    onClose();
    onMade();
  }

  return (
    <Dialog
      open
      title="Make a task"
      description="The message and its files go along in the task."
      onOpenChange={onClose}
    >
      {projects.length === 0 && (
        <p className="text-sm text-text-muted">You need a project to put the task in.</p>
      )}
      {projects.length > 0 && (
        <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
          <FormField label="Name" name="title" defaultValue={firstLine(message)} error={error} />
          <Select
            label="Project"
            name="projectKey"
            defaultValue={room.project?.key ?? projects[0]?.key}
            options={projects.map(({ key, name }) => ({ value: key, label: name }))}
          />
          {failed && <Alert>Could not make the task. Try again.</Alert>}
          <Button type="submit" className="w-full" disabled={busy}>
            Make task
          </Button>
        </form>
      )}
    </Dialog>
  );
}
