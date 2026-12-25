import type { Backups } from "@devidian/shared";
import { useEffect, useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Card } from "../../../components/ui/Card.js";
import { showProblem } from "../../../components/ui/toasts.js";
import { timeAgo } from "../../../lib/time-ago.js";
import { getBackups, startBackup } from "../backups.api.js";

const LOOK_AGAIN = 2000;

function sizeLabel(bytes: number) {
  const megabytes = bytes / (1024 * 1024);
  if (megabytes < 1) {
    return "less than 1 MB";
  }
  if (megabytes < 1024) {
    return `${megabytes.toFixed(0)} MB`;
  }
  return `${(megabytes / 1024).toFixed(1)} GB`;
}

function lastLine({ last, running }: Backups) {
  if (running) {
    return "Making a backup…";
  }
  if (!last) {
    return "No backup yet";
  }
  return `Last backup ${timeAgo(last.madeAt).toLowerCase()}, ${sizeLabel(last.bytes)}`;
}

// Tells whether backups go well. They hold everyone's private things, so they stay on the server.
export function BackupsCard({ initial }: { initial: Backups }) {
  const [backups, setBackups] = useState(initial);
  const { state, running, failedAt, count, kept, time } = backups;

  useEffect(() => {
    if (!running) {
      return undefined;
    }
    const timer = setInterval(() => {
      getBackups().then(setBackups, () => undefined);
    }, LOOK_AGAIN);
    return () => {
      clearInterval(timer);
    };
  }, [running]);

  async function start() {
    try {
      setBackups(await startBackup());
    } catch {
      showProblem("Could not start a backup");
    }
  }

  return (
    <section className="mx-6 max-w-2xl space-y-3 md:mx-10">
      <div>
        <h2 className="font-medium">Backups</h2>
        <p className="text-sm text-text-muted">
          The database and all files, every day. They hold everyone&apos;s private things too, so
          they stay on the server.
        </p>
      </div>
      <Card className="space-y-4">
        {state === "off" && (
          <p className="text-sm">Backups are turned off in the settings of the server.</p>
        )}
        {state === "no-program" && (
          <Alert>No backups are made: this server doesn&apos;t have the program pg_dump.</Alert>
        )}
        {failedAt && (
          <Alert>
            The backup of {timeAgo(failedAt).toLowerCase()} went wrong. The log of the server says
            why.
          </Alert>
        )}
        {state === "on" && (
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-0 flex-1 text-sm">
              <p role="status">{lastLine(backups)}</p>
              <p className="text-text-muted">
                Every day at {time}, on the clock of the server. {count} of at most {kept} kept.
              </p>
            </div>
            <Button variant="secondary" disabled={running} onClick={() => void start()}>
              Back up now
            </Button>
          </div>
        )}
      </Card>
    </section>
  );
}
