import type { Updates } from "@devidian/shared";
import { useEffect, useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Card } from "../../../components/ui/Card.js";
import { showProblem } from "../../../components/ui/toasts.js";
import { checkUpdates } from "../updates.api.js";
import { UpdateCommand } from "./UpdateCommand.js";
import { VersionRows } from "./VersionRows.js";

const HOUR = 60 * 60 * 1000;

function isOld({ checkedAt }: Updates) {
  return !checkedAt || Date.now() - new Date(checkedAt).getTime() > HOUR;
}

export function UpdatesSettings({ initial }: { initial: Updates }) {
  const [updates, setUpdates] = useState(initial);
  const [checking, setChecking] = useState(() => isOld(initial));
  const { changes, channel, isNew, problem } = updates;

  useEffect(() => {
    if (!checking) {
      return;
    }
    checkUpdates()
      .then(setUpdates, () => {
        showProblem("Could not check for updates");
      })
      .finally(() => {
        setChecking(false);
      });
  }, [checking]);

  return (
    <div className="mx-6 max-w-2xl space-y-10 md:mx-10">
      <section className="space-y-3">
        <div>
          <h2 className="font-medium">Version</h2>
          <p className="text-sm text-text-muted">
            Devidian asks GitHub for the newest version when an admin opens this page.
          </p>
        </div>
        {problem && !checking && <Alert>{problem}</Alert>}
        <Card className="space-y-4">
          <VersionRows updates={updates} checking={checking} />
          <Button
            variant="secondary"
            disabled={checking}
            onClick={() => {
              setChecking(true);
            }}
          >
            Check for updates
          </Button>
        </Card>
      </section>
      {isNew && changes.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-medium">What&apos;s new</h2>
          <Card>
            <ul className="list-disc space-y-1.5 pl-4 text-sm break-words">
              {changes.map((change, index) => (
                <li key={index}>{change}</li>
              ))}
            </ul>
          </Card>
        </section>
      )}
      <UpdateCommand channel={channel} />
    </div>
  );
}
