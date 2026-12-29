import { request as httpRequest, type RequestOptions } from "node:http";
import { request as httpsRequest } from "node:https";
import { publicAddressOf } from "./public-address.js";

export interface SafeRequest {
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: string;
  timeout?: number;
  // Only its status matters.
  skipsText?: boolean;
}

export interface SafeResponse {
  status: number;
  text: string;
}

const TIMEOUT = 10_000;
const LARGEST = 20 * 1024 * 1024;

function requestFor(url: URL) {
  if (url.protocol === "https:") {
    return httpsRequest;
  }
  return httpRequest;
}

function lengthOf(body: string | undefined) {
  if (body === undefined) {
    return {};
  }
  return { "content-type": "application/json", "content-length": Buffer.byteLength(body) };
}

// Asks an address someone filled in, which may not be inside the network of the server unless it
// is allowed. It doesn't follow redirects, as those could lead there after all.
export async function safeRequest(
  { method, url: address, headers, body, timeout = TIMEOUT, skipsText = false }: SafeRequest,
  allowedHosts: string[],
): Promise<SafeResponse> {
  const url = new URL(address);
  const found = await publicAddressOf(url.hostname, allowedHosts);
  const options: RequestOptions = {
    method,
    headers: { ...headers, ...lengthOf(body), "user-agent": "Devidian" },
    signal: AbortSignal.timeout(timeout),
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
      const status = response.statusCode ?? 0;
      if (skipsText) {
        response.destroy();
        resolve({ status, text: "" });
        return;
      }
      const chunks: Buffer[] = [];
      let size = 0;
      response.on("data", (chunk: Buffer) => {
        size += chunk.length;
        chunks.push(chunk);
        if (size > LARGEST) {
          response.destroy(new Error("The answer is too large"));
        }
      });
      response.on("error", reject);
      response.on("end", () => {
        resolve({ status, text: Buffer.concat(chunks).toString("utf8") });
      });
    });
    request.on("error", reject);
    request.end(body);
  });
}
