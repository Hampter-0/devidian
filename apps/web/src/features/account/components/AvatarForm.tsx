import { AVATAR_MAX_BYTES, AVATAR_TYPES, type SessionUser } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { ImageUp, Trash2 } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Avatar } from "../../../components/ui/Avatar.js";
import { Button } from "../../../components/ui/Button.js";
import { Label } from "../../../components/ui/Label.js";
import { removeAvatar, uploadAvatar } from "../account.api.js";

function validationError(file: File) {
  if (!(AVATAR_TYPES as readonly string[]).includes(file.type)) {
    return "Use a PNG, JPG or WebP image.";
  }
  if (file.size > AVATAR_MAX_BYTES) {
    return "The photo can be at most 2 MB.";
  }
  return undefined;
}

export function AvatarForm({ user }: { user: SessionUser }) {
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
      setError("Could not update your photo. Try again.");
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
    void run(() => uploadAvatar(file));
  }

  return (
    <div className="space-y-3">
      <Label htmlFor="avatar">Photo</Label>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={user.name} src={user.image} size="lg" className="size-16 text-lg" />
        <input
          ref={input}
          id="avatar"
          type="file"
          accept={AVATAR_TYPES.join(",")}
          className="sr-only"
          onChange={handleFile}
        />
        <Button variant="secondary" disabled={busy} onClick={() => input.current?.click()}>
          <ImageUp />
          Upload photo
        </Button>
        {user.image && (
          <Button variant="ghost" disabled={busy} onClick={() => void run(removeAvatar)}>
            <Trash2 />
            Remove
          </Button>
        )}
      </div>
      <p className="text-sm text-text-muted">PNG, JPG or WebP, up to 2 MB.</p>
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
