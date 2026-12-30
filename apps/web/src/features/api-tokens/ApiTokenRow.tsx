import type { ApiToken } from "@devidian/shared";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "../../components/ui/Badge.js";
import { Button } from "../../components/ui/Button.js";
import { timeAgo } from "../../lib/time-ago.js";
import { DeleteApiTokenDialog } from "./DeleteApiTokenDialog.js";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

function isOver({ expiresAt }: ApiToken) {
  return expiresAt !== null && new Date(expiresAt) <= new Date();
}

function untilLine(token: ApiToken) {
  if (!token.expiresAt) {
    return "Keeps working";
  }
  const until = day.format(new Date(token.expiresAt));
  if (isOver(token)) {
    return `Stopped working on ${until}`;
  }
  return `Works until ${until}`;
}

function usedLine({ lastUsedAt }: ApiToken) {
  if (!lastUsedAt) {
    return "Never used";
  }
  return `Last used ${timeAgo(lastUsedAt).toLowerCase()}`;
}

export function ApiTokenRow({ token }: { token: ApiToken }) {
  const [deleting, setDeleting] = useState(false);
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1 text-sm">
        <div className="flex items-center gap-2">
          <p className="truncate font-medium">{token.name}</p>
          {token.access === "read" && <Badge>Read only</Badge>}
          {isOver(token) && <Badge tone="danger">Expired</Badge>}
        </div>
        <p className="text-text-muted">
          dvd_…{token.ending} - {usedLine(token)}
        </p>
        <p className="text-text-muted">{untilLine(token)}</p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Delete ${token.name}`}
        onClick={() => {
          setDeleting(true);
        }}
      >
        <Trash2 />
      </Button>
      {deleting && (
        <DeleteApiTokenDialog
          token={token}
          onClose={() => {
            setDeleting(false);
          }}
        />
      )}
    </li>
  );
}
