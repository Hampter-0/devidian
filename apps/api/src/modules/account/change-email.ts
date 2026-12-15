import type { ChangeEmailInput } from "@devidian/shared";
import { isAPIError } from "better-auth/api";
import type { Auth, AuthEmails } from "../auth/auth.js";

export type ChangeEmailResult = "ok" | "wrong-password" | "same-email";

// Where the confirmation link lands; Better Auth adds `error` when the link is invalid or expired.
export const EMAIL_CHANGED_URL = "/settings/account?emailChange=done";

type Emails = Pick<AuthEmails, "sendEmailChangeRequested">;

async function passwordMatches(auth: Auth, headers: Headers, password: string) {
  try {
    await auth.api.verifyPassword({ headers, body: { password } });
    return true;
  } catch (error) {
    if (isAPIError(error)) {
      return false;
    }
    throw error;
  }
}

// Asks for the password first, so a borrowed signed-in laptop can't take over the account.
export async function changeEmail(
  auth: Auth,
  emails: Emails,
  headers: Headers,
  { newEmail, password }: ChangeEmailInput,
): Promise<ChangeEmailResult> {
  const session = await auth.api.getSession({ headers });
  if (!session) {
    return "wrong-password";
  }
  if (session.user.email === newEmail) {
    return "same-email";
  }
  if (!(await passwordMatches(auth, headers, password))) {
    return "wrong-password";
  }
  await emails.sendEmailChangeRequested(session.user, newEmail);
  await auth.api.changeEmail({ headers, body: { newEmail, callbackURL: EMAIL_CHANGED_URL } });
  return "ok";
}
