export function inviteUrl(appUrl: string, token: string) {
  return `${appUrl}/join/${token}`;
}
