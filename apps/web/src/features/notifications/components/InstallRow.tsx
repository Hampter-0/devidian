import { Button } from "../../../components/ui/Button.js";
import { isAppleMobile, isInstalled, useInstallOffer } from "../../../lib/install-app.js";

// Nothing when it is installed already, or when this browser can't.
export function InstallRow() {
  const install = useInstallOffer();
  if (isInstalled()) {
    return null;
  }
  if (install) {
    return (
      <div className="flex items-center gap-4 border-b border-border pb-4">
        <div className="min-w-0 flex-1 text-sm">
          <p>Install the app</p>
          <p className="text-text-muted">Devidian in a window of its own, with its own icon.</p>
        </div>
        <Button variant="secondary" onClick={() => void install()}>
          Install
        </Button>
      </div>
    );
  }
  if (isAppleMobile()) {
    return (
      <div className="border-b border-border pb-4 text-sm">
        <p>Install the app</p>
        <p className="text-text-muted">
          Tap the Share button of your browser and then Add to Home Screen.
        </p>
      </div>
    );
  }
  return null;
}
