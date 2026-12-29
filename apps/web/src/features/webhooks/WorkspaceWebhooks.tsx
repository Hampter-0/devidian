import type { Webhook } from "@devidian/shared";
import { WebhookList } from "./WebhookList.js";

export function WorkspaceWebhooks({ webhooks }: { webhooks: Webhook[] }) {
  return (
    <section className="mx-6 max-w-2xl space-y-4 md:mx-10">
      <div>
        <h2 className="font-medium">Webhooks</h2>
        <p className="text-sm text-text-muted">
          Tell a chat or another program what happens in every project you can see. For one project,
          add it in the settings of that project.
        </p>
      </div>
      <WebhookList webhooks={webhooks} projectKey={null} />
    </section>
  );
}
