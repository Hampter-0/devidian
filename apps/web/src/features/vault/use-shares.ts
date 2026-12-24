import type { Share, ShareLevel, ShareTarget } from "@devidian/shared";
import { useEffect, useState } from "react";
import type { PickOption } from "../../components/ui/use-pick-search.js";
import { addShares, changeShare, listReaders, listShares, removeShare } from "./share.api.js";

export interface ReaderOption extends PickOption {
  kind: "person" | "team";
}

type Readers = Awaited<ReturnType<typeof listReaders>>;

function optionsOf({ members, teams }: Readers): ReaderOption[] {
  return [
    ...teams.map(({ id, name }) => ({ kind: "team" as const, id, name, detail: "Team" })),
    ...members.map(({ id, name, image, email }) => ({
      kind: "person" as const,
      id,
      name,
      image,
      detail: email,
    })),
  ];
}

// Who something in a vault is shared with, and changing that.
export function useShares(base: string, { noteId, folderId }: ShareTarget) {
  const [shares, setShares] = useState<Share[]>();
  const [readers, setReaders] = useState<ReaderOption[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    Promise.all([listShares(base, { noteId, folderId }), listReaders()])
      .then(([list, found]) => {
        setShares(list);
        setReaders(optionsOf(found));
      })
      .catch(() => {
        setFailed(true);
      });
  }, [base, noteId, folderId]);

  async function attempt(action: () => Promise<void>) {
    setFailed(false);
    try {
      await action();
      setShares(await listShares(base, { noteId, folderId }));
      return true;
    } catch {
      setFailed(true);
      return false;
    }
  }

  return {
    shares,
    readers,
    failed,
    add: (picked: ReaderOption[], level: ShareLevel) => {
      const idsOf = (wanted: ReaderOption["kind"]) =>
        picked.filter(({ kind }) => kind === wanted).map(({ id }) => id);
      const personIds = idsOf("person");
      const teamIds = idsOf("team");
      return attempt(() =>
        addShares(base, { target: { noteId, folderId }, personIds, teamIds, level }),
      );
    },
    change: (id: string, level: ShareLevel) => attempt(() => changeShare(base, id, level)),
    remove: (id: string) => attempt(() => removeShare(base, id)),
  };
}

export type SharesState = ReturnType<typeof useShares>;
