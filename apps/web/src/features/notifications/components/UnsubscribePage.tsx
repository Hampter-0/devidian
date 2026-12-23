import { NOTIFICATION_TOPICS, type NotificationKind, type Workspace } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { CenteredPage } from "../../../components/ui/CenteredPage.js";
import { unsubscribe } from "../notification-settings.api.js";

interface UnsubscribePageProps {
  workspace: Workspace;
  token: string;
  kind: NotificationKind | undefined;
}

type Status = "idle" | "pending" | "done" | "failed";

function question(kind: NotificationKind | undefined) {
  if (kind) {
    return `Stop emails about ${NOTIFICATION_TOPICS[kind]}?`;
  }
  return "Stop all notification emails?";
}

export function UnsubscribePage({ workspace, token, kind }: UnsubscribePageProps) {
  const [status, setStatus] = useState<Status>("idle");

  async function stop(which: NotificationKind | undefined) {
    setStatus("pending");
    try {
      await unsubscribe(token, which);
      setStatus("done");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <CenteredPage title={question(kind)} description={workspace.name} logoUrl={workspace.logoUrl}>
      <div className="space-y-3 text-sm">
        {status === "failed" && <Alert>This link isn&apos;t valid anymore.</Alert>}
        {status === "done" && (
          <Alert tone="success">Done, you won&apos;t get these emails anymore.</Alert>
        )}
        {status !== "done" && (
          <>
            <Button
              className="w-full"
              disabled={status === "pending"}
              onClick={() => void stop(kind)}
            >
              Stop these emails
            </Button>
            {kind && (
              <Button
                variant="secondary"
                className="w-full"
                disabled={status === "pending"}
                onClick={() => void stop(undefined)}
              >
                Stop all notification emails
              </Button>
            )}
          </>
        )}
        <p className="pt-1 text-center text-text-muted">
          Your inbox in the app stays as it is.{" "}
          <Link to="/settings/notifications" className="text-obsidian-300 hover:underline">
            Notification settings
          </Link>
        </p>
      </div>
    </CenteredPage>
  );
}
