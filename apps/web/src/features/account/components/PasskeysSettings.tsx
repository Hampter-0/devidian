import { browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Card } from "../../../components/ui/Card.js";
import type { Passkey } from "../passkeys.api.js";
import { AddPasskeyDialog } from "./AddPasskeyDialog.js";
import { PasskeyRow } from "./PasskeyRow.js";

export function PasskeysSettings({ passkeys }: { passkeys: Passkey[] }) {
  const [adding, setAdding] = useState(false);
  const supported = browserSupportsWebAuthn();
  if (!supported && passkeys.length === 0) {
    return null;
  }
  return (
    <section className="mx-6 max-w-2xl space-y-3 md:mx-10">
      <div>
        <h2 className="font-medium">Passkeys</h2>
        <p className="text-sm text-text-muted">
          Sign in with your fingerprint, face, PIN or security key instead of your password and
          code.
        </p>
      </div>
      <Card className="space-y-4">
        {passkeys.length > 0 && (
          <ul aria-label="Passkeys" className="divide-y divide-border">
            {passkeys.map((passkey) => (
              <PasskeyRow key={passkey.id} passkey={passkey} />
            ))}
          </ul>
        )}
        {supported && (
          <Button
            variant="secondary"
            onClick={() => {
              setAdding(true);
            }}
          >
            Add a passkey
          </Button>
        )}
      </Card>
      {adding && (
        <AddPasskeyDialog
          onClose={() => {
            setAdding(false);
          }}
        />
      )}
    </section>
  );
}
