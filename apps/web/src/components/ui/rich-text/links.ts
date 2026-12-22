const SAFE = /^(https?:|mailto:)/i;

// An address as people type it, with https in front when it has nothing; undefined when it can't
// be a link.
export function toHref(typed: string) {
  const address = typed.trim();
  if (address === "" || /\s/.test(address)) {
    return undefined;
  }
  if (SAFE.test(address)) {
    return address;
  }
  if (/^[a-z][a-z\d+.-]*:(?!\d)/i.test(address)) {
    return undefined;
  }
  if (address.includes("@")) {
    return `mailto:${address}`;
  }
  return `https://${address}`;
}

export function isSafeHref(href: unknown): href is string {
  return typeof href === "string" && SAFE.test(href);
}
