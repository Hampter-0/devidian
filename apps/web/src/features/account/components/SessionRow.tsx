import type { ActiveSession } from "@devidian/shared";
import { Monitor, Smartphone } from "lucide-react";
import { Badge } from "../../../components/ui/Badge.js";
import { Button } from "../../../components/ui/Button.js";
import { lastActive } from "../../../lib/last-active.js";

interface SessionRowProps {
  session: ActiveSession;
  onSignOut: (session: ActiveSession) => void;
}

function details(session: ActiveSession) {
  const parts = ["Active now"];
  if (!session.current) {
    parts[0] = lastActive(session.lastActiveAt);
  }
  if (session.ipAddress) {
    parts.push(session.ipAddress);
  }
  return parts.join(" · ");
}

export function SessionRow({ session, onSignOut }: SessionRowProps) {
  let icon = <Monitor className="size-5 text-text-muted" />;
  if (session.mobile) {
    icon = <Smartphone className="size-5 text-text-muted" />;
  }

  return (
    <li className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      {icon}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-sm font-medium">
          {session.device}
          {session.current && <Badge tone="accent">This device</Badge>}
        </div>
        <p className="text-sm text-text-muted">{details(session)}</p>
      </div>
      {!session.current && (
        <Button
          variant="ghost"
          aria-label={`Sign out ${session.device}`}
          onClick={() => {
            onSignOut(session);
          }}
        >
          Sign out
        </Button>
      )}
    </li>
  );
}
