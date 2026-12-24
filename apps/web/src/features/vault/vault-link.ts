import { showProblem, showToast } from "../../components/ui/toasts.js";
import type { ShareSubject } from "./share.api.js";

// The same address works for everyone; who belongs to the vault is sent on to its own page.
export async function copyVaultLink(vaultId: string, { noteId }: ShareSubject) {
  const url = new URL(`/vault/shared/${vaultId}`, window.location.origin);
  if (noteId) {
    url.searchParams.set("note", noteId);
  }
  try {
    await navigator.clipboard.writeText(url.href);
    showToast("Link copied");
  } catch {
    showProblem("Could not copy the link");
  }
}
