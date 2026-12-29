import type { CodeAccount, CreatedBranch, Repository } from "@devidian/shared";
import { useCallback, useEffect, useState } from "react";
import { reasonOf } from "../../../lib/api.js";
import { Alert } from "../Alert.js";
import { CopyField } from "../CopyField.js";
import { Dialog } from "../Dialog.js";
import { Select } from "../Select.js";
import { BranchForm } from "./BranchForm.js";
import { listCodeAccounts } from "./code-accounts.api.js";
import { ConnectAccount } from "./ConnectAccount.js";

interface CreateBranchDialogProps {
  repositories: Repository[];
  // What to call it, unless they want something else.
  name: string;
  onMade: () => void;
  onClose: () => void;
}

function hasAccount(accounts: CodeAccount[], { provider, url }: Repository) {
  const { origin } = new URL(url);
  return accounts.some((one) => one.provider === provider && one.host === origin);
}

export function CreateBranchDialog(props: CreateBranchDialogProps) {
  const { repositories, name, onMade, onClose } = props;
  const [chosen, setChosen] = useState(repositories[0]);
  const [accounts, setAccounts] = useState<CodeAccount[]>();
  const [failure, setFailure] = useState<string>();
  const [made, setMade] = useState<CreatedBranch>();

  const load = useCallback(
    () =>
      listCodeAccounts().then(setAccounts, (error: unknown) => {
        setFailure(reasonOf(error));
      }),
    [],
  );
  useEffect(() => void load(), [load]);

  const connected = chosen && accounts && hasAccount(accounts, chosen);
  return (
    <Dialog open onOpenChange={onClose} title="Create a branch">
      {failure && <Alert>{failure}</Alert>}
      {made && (
        <div className="space-y-4">
          <Alert tone="success">The branch is there. Get it on your computer with this:</Alert>
          <CopyField label="Command" value={`git fetch && git switch ${made.name}`} />
        </div>
      )}
      {!made && repositories.length > 1 && (
        <Select
          label="Repository"
          options={repositories.map(({ id, path }) => ({ value: id, label: path }))}
          value={chosen?.id}
          onChange={(event) => {
            setChosen(repositories.find(({ id }) => id === event.currentTarget.value));
          }}
        />
      )}
      {!made && chosen && connected === true && (
        <BranchForm
          key={chosen.id}
          repository={chosen}
          name={name}
          onMade={(branch) => {
            setMade(branch);
            onMade();
          }}
        />
      )}
      {!made && chosen && connected === false && (
        <ConnectAccount
          repository={{ ...chosen, host: new URL(chosen.url).origin }}
          purpose="create a branch"
          onDone={() => void load()}
        />
      )}
    </Dialog>
  );
}
