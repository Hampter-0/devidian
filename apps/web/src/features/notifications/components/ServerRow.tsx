import { Button } from "../../../components/ui/Button.js";
import { isAndroidApp, leaveServer } from "../../../lib/android-app.js";

// The Android app works with any server; a browser just goes to another address.
export function ServerRow() {
  if (!isAndroidApp()) {
    return null;
  }
  return (
    <div className="flex items-center gap-4 border-b border-border pb-4">
      <div className="min-w-0 flex-1 text-sm">
        <p>Server</p>
        <p className="truncate text-text-muted">{window.location.host}</p>
      </div>
      <Button variant="secondary" onClick={() => void leaveServer()}>
        Sign out and change
      </Button>
    </div>
  );
}
