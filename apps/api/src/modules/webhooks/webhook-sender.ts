import { safeRequest } from "../../network/safe-request.js";

export interface WebhookRequest {
  url: string;
  headers: Record<string, string>;
  body: string;
}

// Gives the status that came back, and throws when nothing did.
export type SendWebhook = (request: WebhookRequest) => Promise<number>;

export function createSendWebhook(allowedHosts: string[]): SendWebhook {
  return async (request) => {
    const asked = { ...request, method: "POST", skipsText: true };
    const { status } = await safeRequest(asked, allowedHosts);
    return status;
  };
}
