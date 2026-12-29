import { isIP } from "node:net";
import { isPublicAddress } from "../../network/public-address.js";

const ONLY_INSIDE = /(^|\.)(localhost|local|internal|lan|home|test|example)$/;

// Whether a program on the internet can call this server, going by its address.
export function isReachable(appUrl: string) {
  const { protocol, hostname } = new URL(appUrl);
  const host = hostname.replace(/^\[|\]$/g, "");
  if (protocol !== "https:") {
    return false;
  }
  if (isIP(host)) {
    return isPublicAddress(host);
  }
  return host.includes(".") && !ONLY_INSIDE.test(host);
}
