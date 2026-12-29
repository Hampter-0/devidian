import { browserSupportsWebAuthn, WebAuthnAbortService } from "@simplewebauthn/browser";
import { KeyRound } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { ApiError } from "../../../lib/api.js";
import { passkeyProblem } from "../../../lib/passkey-problem.js";
import { offerPasskeys, signInWithPasskey } from "../passkey-sign-in.js";

function problemOf(error: unknown) {
  if (error instanceof ApiError && error.status < 500) {
    return "This passkey doesn't work here anymore. Sign in another way.";
  }
  return passkeyProblem(error);
}

export function PasskeyButton({ onSignedIn }: { onSignedIn: () => void }) {
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string>();

  const finish = useEffectEvent((signedIn: boolean) => {
    if (signedIn) {
      onSignedIn();
    }
  });
  useEffect(() => {
    offerPasskeys().then(finish, (error: unknown) => {
      setProblem(problemOf(error));
    });
    return () => {
      WebAuthnAbortService.cancelCeremony();
    };
  }, []);

  async function start() {
    setPending(true);
    setProblem(undefined);
    try {
      await signInWithPasskey(false);
      onSignedIn();
    } catch (error) {
      setProblem(problemOf(error));
      setPending(false);
    }
  }

  if (!browserSupportsWebAuthn()) {
    return null;
  }
  return (
    <div className="space-y-3">
      <Button
        variant="secondary"
        size="lg"
        className="w-full"
        disabled={pending}
        onClick={() => void start()}
      >
        <KeyRound />
        Sign in with a passkey
      </Button>
      {problem && <Alert>{problem}</Alert>}
    </div>
  );
}
