import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, expect, it } from "vitest";
import { isPublicAddress } from "../../network/public-address.js";
import { createSendWebhook } from "./webhook-sender.js";

let port: number;
let heard: { request: IncomingMessage; body: string }[];
const server = createServer((request, response) => {
  let body = "";
  request.on("data", (part: Buffer) => {
    body += part.toString();
  });
  request.on("end", () => {
    heard.push({ request, body });
    response.writeHead(302, { location: "/elsewhere" }).end("moved");
  });
});

beforeEach(async () => {
  heard = [];
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  port = (server.address() as AddressInfo).port;
});

afterEach(async () => {
  await new Promise((resolve) => server.close(resolve));
});

const post = (host: string, allowed: string[] = []) =>
  createSendWebhook(allowed)({
    url: `http://${host}:${String(port)}/hook?token=1`,
    headers: { "webhook-id": "1" },
    body: '{"name":"Hämpter"}',
  });

it("posts to a host that is allowed, and doesn't follow where that points", async () => {
  expect(await post("127.0.0.1", ["127.0.0.1"])).toBe(302);
  expect(heard).toHaveLength(1);
  expect(heard[0]?.body).toBe('{"name":"Hämpter"}');
  expect(heard[0]?.request.url).toBe("/hook?token=1");
  expect(heard[0]?.request.headers).toMatchObject({
    "content-type": "application/json",
    "user-agent": "Devidian",
    "webhook-id": "1",
  });
});

it("stays out of the network of the server", async () => {
  for (const host of ["127.0.0.1", "localhost", "[::1]", "2130706433", "0x7f.1", "0.0.0.0"]) {
    await expect(post(host), host).rejects.toThrow("inside the network of the server");
  }
  expect(heard).toEqual([]);
});

it("knows which addresses are public", () => {
  const inside = [
    "10.1.2.3",
    "172.20.0.2",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "::1",
    "::",
    "fd00::1",
    "fe80::1",
    "::ffff:127.0.0.1",
    "::ffff:a00:1",
    "64:ff9b::a00:1",
  ];
  expect(inside.filter(isPublicAddress)).toEqual([]);
  const outside = ["93.184.215.14", "172.32.0.1", "2606:4700::1111", "::ffff:8.8.8.8"];
  expect(outside.filter(isPublicAddress)).toEqual(outside);
});
