import type { UpdateChannel } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { Copy } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { Card } from "../../../components/ui/Card.js";
import { showProblem, showToast } from "../../../components/ui/toasts.js";

const PULL = "cd /srv/devidian && docker compose pull && docker compose up -d --wait";
const BUILD = "git pull && docker compose -f docker-compose.prod.yml up -d --build --wait";

function commandFor(channel: UpdateChannel) {
  if (channel === "source") {
    return { command: BUILD, hint: "Run this on the server, in the folder with the code." };
  }
  if (channel === "main") {
    return {
      command: PULL,
      hint: "Run this on the server. Change the folder if Devidian is somewhere else. A new change can take ten minutes to become available.",
    };
  }
  return {
    command: PULL,
    hint: "Run this on the server. Change the folder if Devidian is somewhere else. If DEVIDIAN_IMAGE in the .env names a version, change that first.",
  };
}

export function UpdateCommand({ channel }: { channel: UpdateChannel }) {
  const { command, hint } = commandFor(channel);

  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      showToast("Command copied");
    } catch {
      showProblem("Could not copy the command");
    }
  }

  return (
    <section className="space-y-3">
      <div>
        <h2 className="font-medium">How to update</h2>
        <p className="text-sm text-text-muted">{hint}</p>
      </div>
      <Card className="space-y-4">
        <code className="block text-sm">
          {command.split(" ").map((word, index) => (
            <span key={index}>
              <span className="whitespace-nowrap">{word}</span>{" "}
            </span>
          ))}
        </code>
        <Button variant="secondary" onClick={() => void copy()}>
          <Copy />
          Copy command
        </Button>
        <p className="text-sm text-text-muted">
          Devidian is away for a moment while it starts again. Going back to an older version needs
          a backup from before the update:{" "}
          <Link to="/settings/workspace" className="text-text underline underline-offset-4">
            make one first
          </Link>
          .
        </p>
      </Card>
    </section>
  );
}
