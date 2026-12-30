import type { Updates } from "@devidian/shared";
import { Badge } from "../../../components/ui/Badge.js";
import { timeAgo } from "../../../lib/time-ago.js";

function statusLine({ checkedAt }: Updates, checking: boolean) {
  if (checking) {
    return "Checking…";
  }
  if (!checkedAt) {
    return "Not checked yet";
  }
  return `Checked ${timeAgo(checkedAt).toLowerCase()}`;
}

function StateBadge({ latest, isNew }: Updates) {
  if (!latest) {
    return null;
  }
  if (isNew) {
    return <Badge tone="accent">Update available</Badge>;
  }
  return <Badge tone="success">Up to date</Badge>;
}

export function VersionRows({ updates, checking }: { updates: Updates; checking: boolean }) {
  const { installed, latest } = updates;
  return (
    <>
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-3 text-sm">
        <dt className="text-text-muted">Installed</dt>
        <dd className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {installed}
          <StateBadge {...updates} />
        </dd>
        <dt className="text-text-muted">Newest</dt>
        <dd className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {!latest && "Unknown"}
          {latest && (
            <>
              {latest.name}
              <span className="text-text-muted">{timeAgo(latest.madeAt)}</span>
              <a
                href={latest.url}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-4"
              >
                View on GitHub
              </a>
            </>
          )}
        </dd>
      </dl>
      <p role="status" className="text-sm text-text-muted">
        {statusLine(updates, checking)}
      </p>
    </>
  );
}
