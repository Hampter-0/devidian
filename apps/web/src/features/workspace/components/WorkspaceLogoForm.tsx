import { LOGO_MAX_BYTES, LOGO_TYPES } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { ImageUp, Trash2 } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Label } from "../../../components/ui/Label.js";
import { WorkspaceLogo } from "../../../components/ui/WorkspaceLogo.js";
import { removeLogo, uploadLogo } from "../workspace.api.js";

function validationError(file: File) {
  if (!(LOGO_TYPES as readonly string[]).includes(file.type)) {
    return "Use a PNG, JPG, WebP or SVG image.";
  }
  if (file.size > LOGO_MAX_BYTES) {
    return "The logo can be at most 2 MB.";
  }
  return undefined;
}

export function WorkspaceLogoForm({ logoUrl }: { logoUrl: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<unknown>) {
    setError(undefined);
    setBusy(true);
    try {
      await action();
      await router.invalidate();
    } catch {
      setError("Could not update the logo. Try again.");
    }
    setBusy(false);
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    const invalid = validationError(file);
    if (invalid) {
      setError(invalid);
      return;
    }
    void run(() => uploadLogo(file));
  }

  return (
    <div className="space-y-3">
      <Label htmlFor="workspace-logo">Logo</Label>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex size-16 items-center justify-center rounded-xl border border-border bg-panel-raised">
          <WorkspaceLogo logoUrl={logoUrl} size={40} />
        </div>
        <input
          ref={input}
          id="workspace-logo"
          type="file"
          accept={LOGO_TYPES.join(",")}
          className="sr-only"
          onChange={handleFile}
        />
        <Button variant="secondary" disabled={busy} onClick={() => input.current?.click()}>
          <ImageUp />
          Upload logo
        </Button>
        {logoUrl && (
          <Button variant="ghost" disabled={busy} onClick={() => void run(removeLogo)}>
            <Trash2 />
            Remove
          </Button>
        )}
      </div>
      <p className="text-sm text-text-muted">
        PNG, JPG, WebP or SVG, up to 2 MB. A square image works best.
      </p>
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
