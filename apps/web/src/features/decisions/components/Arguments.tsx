import { POLL_ARGUMENT_MAX, type PollArgument } from "@devidian/shared";
import { Minus, Plus, X } from "lucide-react";
import { AddLine } from "../../../components/ui/polls/AddLine.js";
import { cn } from "../../../lib/cn.js";

interface ArgumentsProps {
  pro: boolean;
  list: PollArgument[];
  userId: string;
  // Off once voting has ended.
  editable: boolean;
  onAdd: (text: string) => Promise<boolean>;
  onRemove: (id: string) => void;
}

function wordsFor(pro: boolean) {
  if (pro) {
    return { title: "For", add: "Add a reason for", Icon: Plus };
  }
  return { title: "Against", add: "Add a reason against", Icon: Minus };
}

// What speaks for an option, or against it.
export function Arguments({ pro, list, userId, editable, onAdd, onRemove }: ArgumentsProps) {
  const { title, add, Icon } = wordsFor(pro);
  return (
    <section aria-label={title} className="min-w-0 space-y-1.5">
      <h4 className="text-xs font-medium text-text-muted">{title}</h4>
      <ul className="space-y-1.5">
        {list.map(({ id, text, author }) => (
          <li key={id} className="group/argument flex items-start gap-2 text-sm">
            <Icon
              aria-hidden
              className={cn("mt-0.5 size-4 shrink-0 text-danger", pro && "text-success")}
            />
            <span className="min-w-0 flex-1 wrap-anywhere">
              {text}
              <span className="block text-xs text-text-muted">
                {author?.name ?? "Someone who left"}
              </span>
            </span>
            {editable && author?.id === userId && (
              <button
                type="button"
                aria-label={`Remove ${text}`}
                onClick={() => {
                  onRemove(id);
                }}
                className="cursor-pointer rounded text-text-muted opacity-60 hover:text-text hover:opacity-100"
              >
                <X className="size-3.5" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {list.length === 0 && !editable && <p className="text-sm text-text-muted">Nothing</p>}
      {editable && <AddLine label={add} maxLength={POLL_ARGUMENT_MAX} onAdd={onAdd} />}
    </section>
  );
}
