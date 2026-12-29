import {
  browserSupportsWebAuthnAutofill,
  startAuthentication,
  type PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import { ApiError, apiFetch } from "../../lib/api.js";

// With `quietly` the browser only offers them in the email field, without a window of its own.
export async function signInWithPasskey(quietly: boolean) {
  const response = await apiFetch("/api/auth/passkey/generate-authenticate-options");
  const optionsJSON = (await response.json()) as PublicKeyCredentialRequestOptionsJSON;
  const answer = await startAuthentication({ optionsJSON, useBrowserAutofill: quietly });
  await apiFetch("/api/auth/passkey/verify-authentication", "POST", { response: answer });
}

// Waits until someone picks one in the email field; false when they do something else.
export async function offerPasskeys() {
  if (!(await browserSupportsWebAuthnAutofill())) {
    return false;
  }
  try {
    await signInWithPasskey(true);
    return true;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    return false;
  }
}
