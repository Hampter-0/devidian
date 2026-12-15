import { useState } from "react";
import { sendEmailCode, type TwoFactorMethod } from "../two-factor.api.js";

interface TwoFactorOptionsProps {
  method: TwoFactorMethod;
  hasAuthenticator: boolean;
  onSwitch: (method: TwoFactorMethod) => void;
  onRestart: () => void;
}

function OptionButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className="text-sm text-obsidian-300 hover:text-obsidian-100"
      onClick={onClick}
    >
      {label}
    </button>
  );
}

export function TwoFactorOptions({
  method,
  hasAuthenticator,
  onSwitch,
  onRestart,
}: TwoFactorOptionsProps) {
  const [sent, setSent] = useState(false);

  async function emailCode() {
    await sendEmailCode();
    setSent(true);
    onSwitch("otp");
  }

  let emailLabel = "Email me a code instead";
  if (method === "otp") {
    emailLabel = "Send a new code";
  }

  return (
    <div className="flex flex-col items-center gap-2">
      {method !== "totp" && hasAuthenticator && (
        <OptionButton
          label="Use your authenticator app"
          onClick={() => {
            onSwitch("totp");
          }}
        />
      )}
      <OptionButton label={emailLabel} onClick={() => void emailCode()} />
      {sent && method === "otp" && (
        <p role="status" className="text-sm text-text-muted">
          Sent. Check your inbox.
        </p>
      )}
      {method !== "backup" && hasAuthenticator && (
        <OptionButton
          label="Use a backup code"
          onClick={() => {
            onSwitch("backup");
          }}
        />
      )}
      <OptionButton label="Back to sign in" onClick={onRestart} />
    </div>
  );
}
