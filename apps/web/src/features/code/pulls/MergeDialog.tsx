import type { MergeMethod, PullPage } from "@devidian/shared";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Checkbox } from "../../../components/ui/Checkbox.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { Select } from "../../../components/ui/Select.js";
import { useSubmit } from "../../../components/ui/use-submit.js";
import { useOpenPull } from "./pull-context.js";
import { mergePull } from "./pulls.api.js";

const METHODS: Record<MergeMethod, string> = {
  merge: "Merge with all its commits",
  squash: "Squash into one commit",
  rebase: "Rebase its commits",
};

interface MergeDialogProps {
  page: PullPage;
  details: NonNullable<PullPage["details"]>;
  onClose: () => void;
}

export function MergeDialog({ page, details, onClose }: MergeDialogProps) {
  const { place, reload } = useOpenPull();
  const { branch, target, title } = page.pull;
  const { methods, canDeleteBranch } = details.merge;
  const [method, setMethod] = useState<MergeMethod>(methods[0] ?? "merge");
  const [deletesBranch, setDeletesBranch] = useState(canDeleteBranch);
  const { pending, failure, submit } = useSubmit(onClose);
  const isFine = details.checks.every(({ state }) => state === "passed" || state === null);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    await submit(async () => {
      await mergePull(place, { method, headSha: details.headSha, deletesBranch });
      await reload();
    });
  }

  return (
    <Dialog open onOpenChange={onClose} title={`Merge into ${target}`} description={title}>
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
        <Select
          label="How"
          options={methods.map((value) => ({ value, label: METHODS[value] }))}
          value={method}
          onChange={(event) => {
            setMethod(event.currentTarget.value as MergeMethod);
          }}
        />
        {canDeleteBranch && (
          <Checkbox
            label={`Delete the branch ${branch} after it`}
            checked={deletesBranch}
            onChange={(event) => {
              setDeletesBranch(event.currentTarget.checked);
            }}
          />
        )}
        {!isFine && <Alert>Not all checks have passed.</Alert>}
        {failure && <Alert>{failure}</Alert>}
        <Button type="submit" className="w-full" disabled={pending}>
          Merge
        </Button>
      </form>
    </Dialog>
  );
}
