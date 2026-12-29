import {
  WEBHOOK_EVENTS,
  WEBHOOK_KINDS,
  createWebhookSchema,
  updateWebhookSchema,
  type Webhook,
  type WebhookKind,
} from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../components/ui/Alert.js";
import { Button } from "../../components/ui/Button.js";
import { CheckboxList } from "../../components/ui/CheckboxList.js";
import { Dialog } from "../../components/ui/Dialog.js";
import { FormField } from "../../components/ui/FormField.js";
import { Select } from "../../components/ui/Select.js";
import { useSubmit } from "../../components/ui/use-submit.js";
import { fieldErrors, formValues, type FieldErrors } from "../../lib/form.js";
import { ADDRESS_EXAMPLES, ADDRESS_HINTS, EVENT_LABELS, KIND_LABELS } from "./webhook-labels.js";
import { createWebhook, updateWebhook } from "./webhooks.api.js";

interface WebhookDialogProps {
  // The one to change; a new one without it.
  webhook?: Webhook;
  projectKey: string | null;
  onSecret: (secret: string | null) => void;
  onClose: () => void;
}

const kinds = WEBHOOK_KINDS.map((kind) => ({ value: kind, label: KIND_LABELS[kind] }));
const events = WEBHOOK_EVENTS.map((event) => ({ value: event, label: EVENT_LABELS[event] }));

function wordsFor(webhook: Webhook | undefined, kind: WebhookKind) {
  if (!webhook) {
    return { title: "New webhook", hint: ADDRESS_HINTS[kind], example: ADDRESS_EXAMPLES[kind] };
  }
  const hint = "Leave it empty to keep the address it has.";
  return { title: "Edit webhook", hint, example: `https://${webhook.host}/…` };
}

export function WebhookDialog({ webhook, projectKey, onSecret, onClose }: WebhookDialogProps) {
  const router = useRouter();
  const [kind, setKind] = useState<WebhookKind>(webhook?.kind ?? "slack");
  const [errors, setErrors] = useState<FieldErrors>({});
  const { pending, failure, submit } = useSubmit(onClose);
  const { title, hint, example } = wordsFor(webhook, kind);

  async function change(id: string, values: Record<string, unknown>) {
    const { url, ...rest } = values;
    const parsed = updateWebhookSchema.safeParse({ ...rest, ...(url !== "" && { url }) });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    await submit(async () => {
      await updateWebhook(id, parsed.data);
      await router.invalidate();
    });
  }

  async function add(values: Record<string, unknown>) {
    const parsed = createWebhookSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    await submit(async () => {
      const { secret } = await createWebhook(projectKey, parsed.data);
      onSecret(secret);
      await router.invalidate();
    });
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    const values = formValues(event.currentTarget, ["events"]);
    if (webhook) {
      await change(webhook.id, values);
      return;
    }
    await add(values);
  }

  return (
    <Dialog open onOpenChange={onClose} title={title}>
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <Select
          label="Send to"
          name="kind"
          options={kinds}
          value={kind}
          onChange={(event) => {
            setKind(event.currentTarget.value as WebhookKind);
          }}
        />
        <FormField
          label="Name"
          name="name"
          defaultValue={webhook?.name}
          placeholder="#development"
          autoFocus
          error={errors.name}
        />
        <FormField
          label="Address"
          name="url"
          type="url"
          autoComplete="off"
          placeholder={example}
          hint={hint}
          error={errors.url}
        />
        <CheckboxList
          label="When"
          name="events"
          options={events}
          inColumns
          defaultValues={webhook?.events ?? ["task.created", "task.completed", "comment.added"]}
        />
        {errors.events && <Alert>{errors.events}</Alert>}
        {failure && <Alert>{failure}</Alert>}
        <Button type="submit" className="w-full" disabled={pending}>
          Save webhook
        </Button>
      </form>
    </Dialog>
  );
}
