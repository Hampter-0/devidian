import { WebAuthnError } from "@simplewebauthn/browser";
import { reasonOf } from "./api.js";

// Undefined when someone closed the window, as they know that already.
export function passkeyProblem(error: unknown) {
  if (
    error instanceof WebAuthnError &&
    error.code === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED"
  ) {
    return "There is already a passkey for your account on this device.";
  }
  if (error instanceof Error && ["NotAllowedError", "AbortError"].includes(error.name)) {
    return undefined;
  }
  if (error instanceof WebAuthnError) {
    return "Your browser or device can't use a passkey here.";
  }
  return reasonOf(error);
}
