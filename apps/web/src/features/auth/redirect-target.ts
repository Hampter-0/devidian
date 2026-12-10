// Only same-site paths, so a crafted ?redirect= link can't send people to another site.
export function safeRedirectTarget(target: string | undefined) {
  if (!target?.startsWith("/") || target.startsWith("//")) {
    return "/";
  }
  return target;
}
