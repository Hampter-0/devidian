import type {
  CreateWebhookInput,
  Person,
  UpdateWebhookInput,
  Webhook,
  WebhookDelivery,
} from "@devidian/shared";

export interface FakeWebhooksState {
  // Those of the workspace are under "".
  webhooks: Record<string, Webhook[]>;
  deliveries: WebhookDelivery[];
  // How the next test goes.
  webhookTest: Pick<WebhookDelivery, "state" | "status" | "error">;
}

export function fakeWebhooksState(): FakeWebhooksState {
  return {
    webhooks: {},
    deliveries: [],
    webhookTest: { state: "sent", status: 200, error: null },
  };
}

export function fakeWebhook(name: string, changes: Partial<Webhook> = {}): Webhook {
  return {
    id: crypto.randomUUID(),
    name,
    kind: "slack",
    host: "hooks.slack.com",
    events: ["task.created"],
    active: true,
    creator: null,
    mayEdit: true,
    last: null,
    ...changes,
  };
}

export function fakeDelivery(changes: Partial<WebhookDelivery> = {}): WebhookDelivery {
  return {
    id: crypto.randomUUID(),
    event: "task.created",
    state: "sent",
    status: 200,
    error: null,
    tries: 1,
    createdAt: new Date().toISOString(),
    nextAt: null,
    ...changes,
  };
}

const SECRET = "whsec_hampter";

function listResponse(list: Webhook[], me: Person, method: string, body: unknown) {
  if (method === "GET") {
    return Response.json(list);
  }
  const { url, ...input } = body as CreateWebhookInput;
  const webhook = fakeWebhook(input.name, { ...input, host: new URL(url).host, creator: me });
  list.push(webhook);
  if (input.kind === "json") {
    return Response.json({ webhook, secret: SECRET }, { status: 201 });
  }
  return Response.json({ webhook, secret: null }, { status: 201 });
}

function change(state: FakeWebhooksState, id: string, changes: UpdateWebhookInput) {
  const { url: _url, ...rest } = changes;
  for (const webhook of Object.values(state.webhooks).flat()) {
    if (webhook.id === id) {
      Object.assign(webhook, rest);
    }
  }
}

function remove(state: FakeWebhooksState, id: string) {
  for (const [place, list] of Object.entries(state.webhooks)) {
    state.webhooks[place] = list.filter((webhook) => webhook.id !== id);
  }
}

export function webhooksResponse(
  state: FakeWebhooksState,
  me: Person,
  url: string,
  method: string,
  body: unknown,
) {
  const place = /^\/api\/(?:projects\/(\w+)\/)?webhooks$/.exec(url);
  if (place) {
    const list = (state.webhooks[place[1] ?? ""] ??= []);
    return listResponse(list, me, method, body);
  }
  const again = /^\/api\/webhook-deliveries\/([\w-]+)\/again$/.exec(url)?.[1];
  if (again) {
    state.deliveries = state.deliveries.map((delivery) => {
      if (delivery.id !== again) {
        return delivery;
      }
      return { ...delivery, state: "waiting", tries: 0 };
    });
    return new Response(null, { status: 204 });
  }
  const [, id, action] = /^\/api\/webhooks\/([\w-]+)(?:\/(\w+))?$/.exec(url) ?? [];
  if (!id) {
    return undefined;
  }
  if (action === "secret") {
    return Response.json({ secret: SECRET });
  }
  if (action === "test") {
    return Response.json(fakeDelivery({ event: "test", ...state.webhookTest }));
  }
  if (action === "deliveries") {
    return Response.json(state.deliveries);
  }
  if (method === "DELETE") {
    remove(state, id);
    return new Response(null, { status: 204 });
  }
  change(state, id, body as UpdateWebhookInput);
  return Response.json({});
}
