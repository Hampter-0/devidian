import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { useSubmit } from "../../../components/ui/use-submit.js";
import { passkeyName, renamePasskey, type Passkey } from "../passkeys.api.js";

interface RenamePasskeyDialogProps {
  passkey: Passkey;
  onClose: () => void;
}

export function RenamePasskeyDialog({ passkey, onClose }: RenamePasskeyDialogProps) {
  const router = useRouter();
  const [name, setName] = useState(passkeyName(passkey));
  const { pending, failure, submit } = useSubmit(onClose);
  return (
    <Dialog open onOpenChange={onClose} title="Rename passkey">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(async () => {
            await renamePasskey(passkey.id, name.trim());
            await router.invalidate();
          });
        }}
      >
        <FormField
          label="Name"
          value={name}
          maxLength={80}
          autoComplete="off"
          onChange={(event) => {
            setName(event.currentTarget.value);
          }}
        />
        {failure && <Alert>{failure}</Alert>}
        <Button type="submit" className="w-full" disabled={pending || name.trim() === ""}>
          Save
        </Button>
      </form>
    </Dialog>
  );
}
