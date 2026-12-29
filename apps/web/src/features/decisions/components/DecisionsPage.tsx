import type { Person, Poll } from "@devidian/shared";
import { Plus, Scale } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { EmptyState } from "../../../components/ui/EmptyState.js";
import { inputOf } from "../../../components/ui/polls/poll-draft.js";
import { PollDialog } from "../../../components/ui/polls/PollDialog.js";
import { createDecision } from "../../../components/ui/polls/polls.api.js";
import { Segments } from "../../../components/ui/Segments.js";
import { DecisionRow } from "./DecisionRow.js";

interface DecisionsPageProps {
  projectKey: string;
  decisions: Poll[];
  people: Person[];
  onOpen: (id: string) => void;
}

type Shown = "open" | "decided";

// Every decision of a project: those still to make, and those that were made.
export function DecisionsPage({ projectKey, decisions, people, onOpen }: DecisionsPageProps) {
  const [shown, setShown] = useState<Shown>("open");
  const [adding, setAdding] = useState(false);
  const decided = decisions.filter(({ outcome }) => outcome);
  const open = decisions.filter(({ outcome }) => !outcome);
  const lists = { open, decided };

  const newButton = (
    <Button
      size="sm"
      onClick={() => {
        setAdding(true);
      }}
    >
      <Plus />
      New decision
    </Button>
  );

  return (
    <div className="px-6 md:px-10">
      {decisions.length === 0 && (
        <EmptyState
          icon={<Scale />}
          title="No decisions yet"
          description="Put the options next to each other with what speaks for and against them, vote, and write down what you chose and why."
          action={newButton}
        />
      )}
      {decisions.length > 0 && (
        <>
          <div className="flex items-center justify-between gap-4 pb-6">
            <Segments
              label="Which decisions"
              value={shown}
              options={[
                { value: "open", label: `Open ${String(open.length)}` },
                { value: "decided", label: `Decided ${String(decided.length)}` },
              ]}
              onChange={setShown}
            />
            {newButton}
          </div>
          <ul aria-label="Decisions" className="space-y-3">
            {lists[shown].map((decision) => (
              <DecisionRow key={decision.id} projectKey={projectKey} decision={decision} />
            ))}
          </ul>
          {lists[shown].length === 0 && (
            <p className="text-sm text-text-muted">There is nothing in this list.</p>
          )}
        </>
      )}
      {adding && (
        <PollDialog
          decision
          people={people}
          onClose={() => {
            setAdding(false);
          }}
          onSave={async (draft) => {
            const { open: _open, ...input } = inputOf(draft);
            onOpen((await createDecision(projectKey, input)).id);
          }}
        />
      )}
    </div>
  );
}
