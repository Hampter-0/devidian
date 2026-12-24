import type { ShareLevel } from "@devidian/shared";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { ChoiceMenu } from "../../../components/ui/ChoiceMenu.js";
import { PickField } from "../../../components/ui/PickField.js";
import { LEVEL_CHOICES } from "../share-levels.js";
import type { ReaderOption, SharesState } from "../use-shares.js";

interface ShareFormProps {
  state: SharesState;
  // Whose vault it is, who needs no share.
  ownerId: string | null;
}

export function ShareForm({ state, ownerId }: ShareFormProps) {
  const [picked, setPicked] = useState<ReaderOption[]>([]);
  const [level, setLevel] = useState<ShareLevel>("viewer");

  async function share() {
    if (await state.add(picked, level)) {
      setPicked([]);
    }
  }

  return (
    <section className="space-y-2 py-6">
      <h3 className="text-base font-medium">Invite people</h3>
      <div className="flex items-start gap-2">
        <PickField
          label="Add people or teams"
          placeholder="Add people or teams"
          listLabel="People and teams"
          emptyText="No one else with that name or email"
          options={state.readers.filter(({ id }) => id !== ownerId)}
          picked={picked}
          onAdd={(reader) => {
            setPicked([...picked, reader]);
          }}
          onRemove={({ id }) => {
            setPicked(picked.filter((reader) => reader.id !== id));
          }}
          after={
            <ChoiceMenu label="Access" value={level} choices={LEVEL_CHOICES} onChange={setLevel} />
          }
        />
        <Button
          size="sm"
          className="h-9"
          disabled={picked.length === 0}
          onClick={() => void share()}
        >
          Share
        </Button>
      </div>
      <p className="text-xs text-text-muted">
        Viewers read, commenters also comment, and editors also change things.
      </p>
    </section>
  );
}
