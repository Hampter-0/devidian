import { request as httpRequest, type RequestOptions } from "node:http";
import { request as httpsRequest } from "node:https";
import { publicAddressOf } from "./public-address.js";

export interface WebhookRequest {
  url: string;
  headers: Record<string, string>;
  body: string;
}

// Gives the status that came back, and throws when nothing did.
export type SendWebhook = (request: WebhookRequest) => Promise<number>;

const TIMEOUT = 10_000;

function requestFor(url: URL) {
  if (url.protocol === "https:") {
    return httpsRequest;
  }
  return httpRequest;
}

export function createSendWebhook(allowedHosts: string[]): SendWebhook {
  return async ({ url: address, headers, body }) => {
    const url = new URL(address);
    const found = await publicAddressOf(url.hostname, allowedHosts);
    const options: RequestOptions = {
      method: "POST",
      headers: {
        ...headers,
        "content-type": "application/json",
        "content-length": Buffer.byteLength(body),
        "user-agent": "Devidian",
      },
      signal: AbortSignal.timeout(TIMEOUT),
      // The address that was checked, as the name could point somewhere else by now.
      lookup: (_host, { all }, done) => {
        if (all) {
          done(null, [found]);
          return;
        }
        done(null, found.address, found.family);
      },
      agent: false,
    };
    return new Promise((resolve, reject) => {
      const request = requestFor(url)(url, options, (response) => {
        response.destroy();
        resolve(response.statusCode ?? 0);
      });
      request.on("error", reject);
      request.end(body);
    });
  };
}
