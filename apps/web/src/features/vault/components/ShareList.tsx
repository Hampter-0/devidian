import type { Share, ShareLevel, VaultHome } from "@devidian/shared";
import { Users } from "lucide-react";
import { Avatar } from "../../../components/ui/Avatar.js";
import { ChoiceMenu, type Choice } from "../../../components/ui/ChoiceMenu.js";
import { LEVEL_CHOICES, LEVEL_NAMES, nameOf } from "../share-levels.js";
import type { SharesState } from "../use-shares.js";

const ROW = "flex min-h-12 items-center gap-3 py-1";
const FIXED = "ml-auto shrink-0 px-2 text-xs text-text-muted";

const CHOICES: Choice<ShareLevel | "remove">[] = [
  ...LEVEL_CHOICES,
  { value: "remove", label: "Remove access" },
];

function HomeRow({ home }: { home: VaultHome }) {
  if (home.kind === "own") {
    return (
      <li className={ROW}>
        <span aria-hidden className="flex">
          <Avatar name={home.name} size="sm" className="size-7" />
        </span>
        <span className="truncate text-sm">{home.name} (you)</span>
        <span className={FIXED}>Owner</span>
      </li>
    );
  }
  return (
    <li className={ROW}>
      <Users aria-hidden className="size-7 shrink-0 p-1 text-text-muted" />
      <span className="truncate text-sm">Everyone in {home.name}</span>
      <span className={FIXED}>{LEVEL_NAMES.editor}</span>
    </li>
  );
}

function ShareRow({ share, state }: { share: Share; state: SharesState }) {
  const { id, person, level, via } = share;
  const name = nameOf(share);

  function change(next: ShareLevel | "remove") {
    if (next === "remove") {
      void state.remove(id);
      return;
    }
    void state.change(id, next);
  }

  return (
    <li className={ROW}>
      {person && (
        <span aria-hidden className="flex">
          <Avatar name={name} src={person.image} size="sm" className="size-7" />
        </span>
      )}
      {!person && <Users aria-hidden className="size-7 shrink-0 p-1 text-text-muted" />}
      <span className="min-w-0">
        <span className="block truncate text-sm">{name}</span>
        {via && <span className="block truncate text-xs text-text-muted">Through {via}</span>}
      </span>
      {via && <span className={FIXED}>{LEVEL_NAMES[level]}</span>}
      {!via && (
        <ChoiceMenu
          label={`Access of ${name}`}
          value={level}
          choices={CHOICES}
          className="ml-auto shrink-0"
          onChange={change}
        />
      )}
    </li>
  );
}

export function ShareList({ home, state }: { home: VaultHome; state: SharesState }) {
  return (
    <ul aria-label="Who has access">
      <HomeRow home={home} />
      {state.shares?.map((share) => (
        <ShareRow key={share.id} share={share} state={state} />
      ))}
    </ul>
  );
}
