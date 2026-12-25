import type { Project, TaskImport } from "@devidian/shared";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { PickFileButton } from "../../../components/ui/PickFileButton.js";
import { SkippedList } from "../../../components/ui/SkippedList.js";
import { showToast } from "../../../components/ui/toasts.js";
import { ApiError } from "../../../lib/api.js";
import { EXAMPLE } from "./example.js";
import { importTasks } from "./task-file.api.js";

interface Preview {
  file: unknown;
  result: TaskImport;
}

function counted(count: number, word: string) {
  if (count === 1) {
    return `1 ${word}`;
  }
  return `${String(count)} ${word}s`;
}

function problemOf(error: unknown) {
  if (error instanceof SyntaxError) {
    return "This file isn't JSON.";
  }
  if (error instanceof ApiError && error.status < 500) {
    return `This file can't be used. ${error.message}`;
  }
  return "Could not read this file. Try again.";
}

export function ImportTasksDialog({ project }: { project: Project }) {
  const router = useRouter();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<Preview>();
  const [problem, setProblem] = useState<string>();
  const [pending, setPending] = useState(false);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    setPreview(undefined);
    setProblem(undefined);
  }

  async function attempt(action: () => Promise<void>) {
    setPending(true);
    setProblem(undefined);
    try {
      await action();
    } catch (error) {
      setProblem(problemOf(error));
    }
    setPending(false);
  }

  const look = (picked: File) =>
    attempt(async () => {
      const file: unknown = JSON.parse(await picked.text());
      setPreview({ file, result: await importTasks(project.key, file, true) });
    });

  const add = ({ file }: Preview) =>
    attempt(async () => {
      const { tasks } = await importTasks(project.key, file, false);
      handleOpenChange(false);
      showToast(`Imported ${counted(tasks, "task")}`);
      await navigate({ to: "/projects/$key", params: { key: project.key } });
      await router.invalidate();
    });

  const result = preview?.result;
  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Import tasks"
      description="Adds the tasks in a JSON file to this project. What is here already stays as it is."
      trigger={<Button variant="secondary">Import tasks</Button>}
    >
      {problem && <Alert>{problem}</Alert>}
      {preview && result && (
        <>
          <div className="space-y-1 text-sm">
            <p>
              This adds {counted(result.tasks, "task")} and {counted(result.subtasks, "subtask")}.
            </p>
            {result.sections.length > 0 && <p>New sections: {result.sections.join(", ")}</p>}
            {result.labels.length > 0 && <p>New labels: {result.labels.join(", ")}</p>}
          </div>
          <SkippedList items={result.skipped.map(({ task, reason }) => ({ what: task, reason }))} />
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setPreview(undefined);
              }}
            >
              Another file
            </Button>
            <Button disabled={pending || result.tasks === 0} onClick={() => void add(preview)}>
              Import {counted(result.tasks, "task")}
            </Button>
          </div>
        </>
      )}
      {!preview && (
        <>
          <PickFileButton
            label="File with tasks"
            accept=".json,application/json"
            disabled={pending}
            onPick={(file) => void look(file)}
          >
            Pick a JSON file
          </PickFileButton>
          <details className="text-sm">
            <summary className="cursor-pointer text-text-muted hover:text-text">
              What such a file looks like
            </summary>
            <pre className="mt-2 max-h-72 overflow-auto rounded-lg border border-border bg-bg p-3 font-mono text-xs/5">
              {EXAMPLE}
            </pre>
          </details>
        </>
      )}
    </Dialog>
  );
}
