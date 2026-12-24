import type { SharedVault } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { FileText, Folder, UserPlus } from "lucide-react";
import { EmptyState } from "../../../components/ui/EmptyState.js";
import { VaultIcon } from "../../../components/ui/VaultIcon.js";

const ROW =
  "flex h-10 items-center gap-2.5 rounded-md px-3 text-sm hover:bg-panel-raised [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-text-muted";

type Item = SharedVault["items"][number];

function ItemLink({ vaultId, item }: { vaultId: string; item: Item }) {
  let note: string | undefined;
  if (item.kind === "note") {
    note = item.id;
  }
  return (
    <Link to="/vault/shared/$id" params={{ id: vaultId }} search={{ note }} className={ROW}>
      {item.kind === "note" && <FileText />}
      {item.kind === "folder" && <Folder />}
      <span className="truncate">{item.name}</span>
    </Link>
  );
}

// What others share with you, by the vault it is in.
export function SharedVaults({ vaults }: { vaults: SharedVault[] }) {
  if (vaults.length === 0) {
    return (
      <div className="pt-10">
        <EmptyState
          icon={<UserPlus />}
          title="Nothing is shared with you yet"
          description="Notes, folders and vaults that someone shares with you show up here."
        />
      </div>
    );
  }
  return (
    <div className="max-w-3xl space-y-6 px-6 py-8 md:px-10">
      {vaults.map(({ id, home, whole, items }) => (
        <section key={id} aria-label={home.name}>
          <h2 className="pb-1 text-sm font-medium">{home.name}</h2>
          <ul className="-mx-3">
            {whole && (
              <li>
                <Link to="/vault/shared/$id" params={{ id }} className={ROW}>
                  <VaultIcon />
                  The whole vault
                </Link>
              </li>
            )}
            {!whole &&
              items.map((item) => (
                <li key={item.id}>
                  <ItemLink vaultId={id} item={item} />
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
