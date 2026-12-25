import type { VaultImport } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { PickFileButton } from "../../../components/ui/PickFileButton.js";
import { SkippedList } from "../../../components/ui/SkippedList.js";
import { ApiError } from "../../../lib/api.js";
import { useVaultContext } from "../vault-context.js";
import { importNotes } from "../vault.api.js";

export interface ImportPlace {
  folderId: string | null;
  name: string;
}

function counted(count: number, word: string) {
  if (count === 1) {
    return `1 ${word}`;
  }
  return `${String(count)} ${word}s`;
}

function problemOf(error: unknown) {
  if (error instanceof ApiError && error.status < 500) {
    return error.message;
  }
  return "Could not import this file. Try again.";
}

export function ImportNotesDialog({ place }: { place: ImportPlace }) {
  const router = useRouter();
  const { base, setImporting } = useVaultContext();
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [result, setResult] = useState<VaultImport>();

  function close() {
    setImporting(undefined);
  }

  async function send(file: File) {
    setPending(true);
    setProblem(undefined);
    try {
      setResult(await importNotes(base, place.folderId, file));
      await router.invalidate();
    } catch (error) {
      setProblem(problemOf(error));
    }
    setPending(false);
  }

  return (
    <Dialog
      open
      title={`Import notes into ${place.name}`}
      description="Pick a zip with markdown files, such as one you exported here or a zipped folder of another notes app."
      onOpenChange={close}
    >
      {problem && <Alert>{problem}</Alert>}
      {!result && (
        <>
          <p className="text-sm text-text-muted">
            Folders, links between notes, properties, drawings and the files that notes show come
            along. Nothing that is here already changes; a note whose name is taken gets a number.
          </p>
          <PickFileButton
            label="Zip with notes"
            accept=".zip,application/zip"
            disabled={pending}
            onPick={(file) => void send(file)}
          >
            {pending && "Importing…"}
            {!pending && "Pick a zip"}
          </PickFileButton>
        </>
      )}
      {result && (
        <>
          <Alert tone="success">
            Imported {counted(result.notes, "note")}, {counted(result.folders, "folder")} and{" "}
            {counted(result.files, "file")}.
          </Alert>
          <SkippedList items={result.skipped.map(({ path, reason }) => ({ what: path, reason }))} />
          <Button className="w-full" onClick={close}>
            Done
          </Button>
        </>
      )}
    </Dialog>
  );
}
