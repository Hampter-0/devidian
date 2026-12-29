import { Button } from "../../../components/ui/Button.js";
import { isAndroidApp, leaveServer } from "../../../lib/android-app.js";

export function OtherServer() {
  if (!isAndroidApp()) {
    return null;
  }
  return (
    <Button variant="ghost" className="w-full" onClick={() => void leaveServer()}>
      Use another server than {window.location.host}
    </Button>
  );
}
