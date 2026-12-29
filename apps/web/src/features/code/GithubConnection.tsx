import type { GithubApp } from "@devidian/shared";
import { useState } from "react";
import { Alert } from "../../components/ui/Alert.js";
import { Button } from "../../components/ui/Button.js";
import { Card } from "../../components/ui/Card.js";
import { GitHubIcon } from "../../components/ui/GitHubIcon.js";
import { ConnectGithubDialog } from "./ConnectGithubDialog.js";
import { DisconnectGithubDialog } from "./DisconnectGithubDialog.js";

interface GithubConnectionProps {
  app: GithubApp | null;
  // Coming back from GitHub without an app.
  failed: boolean;
}

function newsLine({ hearsChanges }: GithubApp) {
  if (hearsChanges) {
    return "Changes on GitHub show up right away.";
  }
  return "GitHub can't reach this server, so it looks for changes every few minutes.";
}

export function GithubConnection({ app, failed }: GithubConnectionProps) {
  const [dialog, setDialog] = useState<"connect" | "disconnect">();
  function close() {
    setDialog(undefined);
  }
  return (
    <section className="mx-6 max-w-2xl space-y-4 md:mx-10">
      <div>
        <h2 className="font-medium">GitHub</h2>
        <p className="text-sm text-text-muted">
          Show branches, pull requests and commits in your projects and tasks. For GitLab, connect a
          repository in the settings of a project.
        </p>
      </div>
      {failed && !app && <Alert>GitHub isn&apos;t connected. Try it again.</Alert>}
      {!app && (
        <Button
          variant="secondary"
          onClick={() => {
            setDialog("connect");
          }}
        >
          <GitHubIcon />
          Connect GitHub
        </Button>
      )}
      {app && (
        <Card className="flex flex-wrap items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1 basis-60 text-sm">
            <a
              href={app.url}
              target="_blank"
              rel="noreferrer"
              className="font-medium hover:underline"
            >
              {app.name}
            </a>
            <p className="text-text-muted">{newsLine(app)}</p>
          </div>
          <a
            href={app.installUrl}
            target="_blank"
            rel="noreferrer"
            className="text-sm font-medium text-obsidian-300 hover:underline"
          >
            Choose repositories
          </a>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setDialog("disconnect");
            }}
          >
            Disconnect
          </Button>
        </Card>
      )}
      {dialog === "connect" && <ConnectGithubDialog onClose={close} />}
      {dialog === "disconnect" && app && <DisconnectGithubDialog app={app} onClose={close} />}
    </section>
  );
}
