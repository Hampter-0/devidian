import type { LookupAddress } from "node:dns";
import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

const inside = new BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  inside.addSubnet(address, prefix, "ipv4");
}
for (const [address, prefix] of [
  ["::", 96],
  ["64:ff9b::", 96],
  ["64:ff9b:1::", 48],
  ["2002::", 16],
  ["fc00::", 7],
  ["fe80::", 10],
  ["fec0::", 10],
  ["ff00::", 8],
] as const) {
  inside.addSubnet(address, prefix, "ipv6");
}

export function isPublicAddress(address: string) {
  if (isIP(address) === 6) {
    return !inside.check(address, "ipv6");
  }
  return !inside.check(address, "ipv4");
}

export class PrivateAddressError extends Error {
  constructor() {
    super("This address is inside the network of the server");
  }
}

// Every member can add a webhook, which may not reach what only the server can.
export async function publicAddressOf(host: string, allowed: string[]): Promise<LookupAddress> {
  const [first, ...others] = await lookup(host.replace(/^\[|\]$/g, ""), { all: true });
  if (!first) {
    throw new Error("Could not find this address");
  }
  const isPublic = [first, ...others].every(({ address }) => isPublicAddress(address));
  if (!isPublic && !allowed.includes(host.toLowerCase())) {
    throw new PrivateAddressError();
  }
  return first;
}
