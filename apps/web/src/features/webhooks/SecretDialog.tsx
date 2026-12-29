import { Button } from "../../components/ui/Button.js";
import { CopyField } from "../../components/ui/CopyField.js";
import { Dialog } from "../../components/ui/Dialog.js";

export function SecretDialog({ secret, onClose }: { secret: string; onClose: () => void }) {
  return (
    <Dialog
      open
      onOpenChange={onClose}
      title="Copy the signing secret"
      description="With it your program can check that a message comes from here. It is only shown now."
      footer={<Button onClick={onClose}>I copied it</Button>}
    >
      <CopyField label="Signing secret" value={secret} />
    </Dialog>
  );
}
