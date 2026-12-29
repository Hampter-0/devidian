import { KeyRound } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { passkeyName, type Passkey } from "../passkeys.api.js";
import { RemovePasskeyDialog } from "./RemovePasskeyDialog.js";
import { RenamePasskeyDialog } from "./RenamePasskeyDialog.js";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function PasskeyRow({ passkey }: { passkey: Passkey }) {
  const [dialog, setDialog] = useState<"rename" | "remove">();
  const name = passkeyName(passkey);

  function close() {
    setDialog(undefined);
  }

  return (
    <li className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      <KeyRound aria-hidden className="size-5 shrink-0 text-text-muted" />
      <div className="min-w-0 flex-1 text-sm">
        <p className="truncate font-medium">{name}</p>
        <p className="text-text-muted">Added {dateFormat.format(passkey.createdAt)}</p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        aria-label={`Rename ${name}`}
        onClick={() => {
          setDialog("rename");
        }}
      >
        Rename
      </Button>
      <Button
        variant="ghost"
        size="sm"
        aria-label={`Remove ${name}`}
        onClick={() => {
          setDialog("remove");
        }}
      >
        Remove
      </Button>
      {dialog === "rename" && <RenamePasskeyDialog passkey={passkey} onClose={close} />}
      {dialog === "remove" && <RemovePasskeyDialog passkey={passkey} onClose={close} />}
    </li>
  );
}
