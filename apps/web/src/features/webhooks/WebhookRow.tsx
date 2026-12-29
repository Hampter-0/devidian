import type { Webhook } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { Ellipsis, KeyRound, Pencil, ScrollText, Send, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/ui/Button.js";
import { DropdownMenu } from "../../components/ui/DropdownMenu.js";
import { Switch } from "../../components/ui/Switch.js";
import { showProblem, showToast } from "../../components/ui/toasts.js";
import { cn } from "../../lib/cn.js";
import { timeAgo } from "../../lib/time-ago.js";
import { DeleteWebhookDialog } from "./DeleteWebhookDialog.js";
import { DeliveriesDialog } from "./DeliveriesDialog.js";
import { WebhookDialog } from "./WebhookDialog.js";
import { KIND_LABELS, problemOf } from "./webhook-labels.js";
import { newWebhookSecret, testWebhook, updateWebhook } from "./webhooks.api.js";

interface WebhookRowProps {
  webhook: Webhook;
  onSecret: (secret: string) => void;
}

function lastLine({ active, last }: Webhook) {
  if (!active) {
    return "Turned off";
  }
  if (!last) {
    return "Nothing sent yet";
  }
  if (last.ok) {
    return `Last sent ${timeAgo(last.at).toLowerCase()}`;
  }
  return `Went wrong ${timeAgo(last.at).toLowerCase()}`;
}

export function WebhookRow({ webhook, onSecret }: WebhookRowProps) {
  const router = useRouter();
  const [dialog, setDialog] = useState<"edit" | "log" | "delete">();
  const { id, name, kind, host, active, creator, last, mayEdit } = webhook;

  function close() {
    setDialog(undefined);
  }

  const opens = (which: typeof dialog) => () => {
    setDialog(which);
  };

  async function turn(on: boolean) {
    try {
      await updateWebhook(id, { active: on });
    } catch {
      showProblem("Could not save that");
    }
    await router.invalidate();
  }

  async function test() {
    try {
      const sent = await testWebhook(id);
      if (sent.state === "sent") {
        showToast("The test arrived");
      } else {
        showProblem(`The test didn't arrive: ${problemOf(sent)}`);
      }
    } catch {
      showProblem("Could not send a test");
    }
    await router.invalidate();
  }

  async function renewSecret() {
    try {
      onSecret(await newWebhookSecret(id));
    } catch {
      showProblem("Could not make a new secret");
    }
  }

  const items = [
    { label: "Send a test", icon: <Send />, onSelect: () => void test() },
    { label: "Show the log", icon: <ScrollText />, onSelect: opens("log") },
  ];
  if (mayEdit) {
    items.push({ label: "Edit", icon: <Pencil />, onSelect: opens("edit") });
  }
  if (mayEdit && kind === "json") {
    items.push({ label: "New secret", icon: <KeyRound />, onSelect: () => void renewSecret() });
  }

  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1 text-sm">
        <p className="truncate font-medium">{name}</p>
        <p className="truncate text-text-muted">
          {KIND_LABELS[kind]} · {host}
          {creator && ` · by ${creator.name}`}
        </p>
        <p className={cn("text-text-muted", active && last?.ok === false && "text-danger")}>
          {lastLine(webhook)}
        </p>
      </div>
      <Switch
        aria-label={`Turn ${name} on`}
        checked={active}
        onCheckedChange={(on) => void turn(on)}
      />
      <DropdownMenu
        align="end"
        trigger={
          <Button variant="ghost" size="icon" aria-label={`Actions for ${name}`}>
            <Ellipsis />
          </Button>
        }
        items={[
          ...items,
          { label: "Delete", icon: <Trash2 />, danger: true, onSelect: opens("delete") },
        ]}
      />
      {dialog === "edit" && (
        <WebhookDialog
          webhook={webhook}
          projectKey={null}
          onSecret={() => undefined}
          onClose={close}
        />
      )}
      {dialog === "log" && <DeliveriesDialog webhook={webhook} onClose={close} />}
      {dialog === "delete" && <DeleteWebhookDialog webhook={webhook} onClose={close} />}
    </li>
  );
}
