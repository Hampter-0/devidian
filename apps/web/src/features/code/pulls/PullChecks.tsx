import type { PullCheck } from "@devidian/shared";
import { Card } from "../../../components/ui/Card.js";
import { ChecksIcon } from "../../../components/ui/code/ChecksIcon.js";

export function PullChecks({ checks }: { checks: PullCheck[] }) {
  if (checks.length === 0) {
    return null;
  }
  return (
    <section aria-label="Checks" className="space-y-2">
      <h3 className="text-sm font-medium">Checks</h3>
      <Card className="p-0">
        <ul className="divide-y divide-border">
          {checks.map(({ name, state, url }, index) => (
            <li key={index} className="flex items-center gap-3 px-4 py-2.5 text-sm">
              <span className="min-w-0 flex-1 truncate">
                {url && (
                  <a href={url} target="_blank" rel="noreferrer" className="hover:underline">
                    {name}
                  </a>
                )}
                {!url && name}
              </span>
              <ChecksIcon checks={state} />
              {!state && <span className="text-text-muted">Skipped</span>}
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}
