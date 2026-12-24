import { Link } from "lucide-react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import type { ShareSubject } from "../share.api.js";
import { useShares } from "../use-shares.js";
import { useVaultContext } from "../vault-context.js";
import { copyVaultLink } from "../vault-link.js";
import { ShareForm } from "./ShareForm.js";
import { ShareList } from "./ShareList.js";

const PART = "-mx-6 border-t border-border px-6";

function ownerOf({ kind, id }: { kind: string; id: string | null }) {
  if (kind === "own") {
    return id;
  }
  return null;
}

// Who can open a note, a folder or the vault, besides the people it belongs to.
export function ShareDialog({ subject }: { subject: ShareSubject }) {
  const { base, vault, setSharing } = useVaultContext();
  const state = useShares(base, subject);
  return (
    <Dialog
      open
      title={`Share ${subject.name}`}
      titleBar
      className="max-w-140 gap-0 pb-4"
      onOpenChange={() => {
        setSharing(undefined);
      }}
    >
      <ShareForm state={state} ownerId={ownerOf(vault.home)} />
      <section className={`${PART} space-y-2 pt-6 pb-4`}>
        {state.failed && <Alert>Something went wrong. Try again.</Alert>}
        <h3 className="text-base font-medium">Who has access?</h3>
        <ShareList home={vault.home} state={state} />
      </section>
      <div className={`${PART} flex justify-end pt-4`}>
        <Button
          variant="secondary"
          size="sm"
          className="h-9 bg-bg"
          onClick={() => void copyVaultLink(vault.id, subject)}
        >
          <Link />
          Copy link
        </Button>
      </div>
    </Dialog>
  );
}
