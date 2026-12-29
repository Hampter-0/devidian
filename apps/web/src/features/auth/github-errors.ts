// Better Auth sends people back with ?error=<code> when GitHub sign-in or linking fails.
export function gitHubErrorMessage(code: string | undefined) {
  if (!code) {
    return undefined;
  }
  if (code.includes("signup")) {
    return "There is no account for this GitHub email. Ask an admin for an invite, or sign in with your password and link GitHub in Settings.";
  }
  if (code === "email_not_verified" || code === "email_not_found") {
    return "Your GitHub account has no verified email address. Verify it on GitHub and try again.";
  }
  if (code === "account_already_linked_to_different_user") {
    return "This GitHub account is already linked to another user.";
  }
  if (code === "unable_to_create_user") {
    return "You can't register with the verified email address of your GitHub account.";
  }
  return "Signing in with GitHub didn't work. Try again.";
}
