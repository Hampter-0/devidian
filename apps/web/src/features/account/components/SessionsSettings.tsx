import type { ActiveSession } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Card } from "../../../components/ui/Card.js";
import { signOutOtherSessions, signOutSession } from "../sessions.api.js";
import { SessionRow } from "./SessionRow.js";

export function SessionsSettings({ sessions }: { sessions: ActiveSession[] }) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const others = sessions.filter((session) => !session.current);

  async function run(action: () => Promise<void>) {
    setFailed(false);
    try {
      await action();
      await router.invalidate();
    } catch {
      setFailed(true);
    }
  }

  return (
    <section className="mx-6 max-w-2xl space-y-3 md:mx-10">
      <div>
        <h2 className="font-medium">Where you're signed in</h2>
        <p className="text-sm text-text-muted">
          We email you when a browser we haven't seen before signs in.
        </p>
      </div>
      <Card className="space-y-4">
        <ul className="divide-y divide-border">
          {sessions.map((session) => (
            <SessionRow
              key={session.id}
              session={session}
              onSignOut={(target) => void run(() => signOutSession(target.id))}
            />
          ))}
        </ul>
        {failed && <Alert>Could not sign out that session. Try again.</Alert>}
        {others.length > 1 && (
          <Button variant="secondary" onClick={() => void run(signOutOtherSessions)}>
            Sign out everywhere else
          </Button>
        )}
      </Card>
    </section>
  );
}
