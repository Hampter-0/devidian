import type { PushPage } from "@devidian/shared";
import { Link } from "@tanstack/react-router";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import type { PushSupport } from "../push-device.js";
import { usePush } from "../use-push.js";
import { InstallRow } from "./InstallRow.js";
import { SettingsSection } from "./SettingsSection.js";
import { SwitchRow } from "./SwitchRow.js";

interface DeviceSettingsProps {
  userId: string;
  initial: PushPage;
}

const HINTS: Record<PushSupport, string> = {
  yes: "Also when Devidian is closed. Below you choose what about.",
  "install-first": "Add Devidian to your home screen first, and open it from there.",
  blocked: "Your browser blocks notifications from this site. Allow them in its site settings.",
  no: "This browser can't show push notifications, or the address doesn't start with https.",
};

export function DeviceSettings({ userId, initial }: DeviceSettingsProps) {
  const { support, on, others, busy, problem, turn, test } = usePush(userId, initial);
  return (
    <SettingsSection title="On this device" description="Only for the browser you use right now.">
      <div className="space-y-4">
        <InstallRow />
        <SwitchRow
          label="Push notifications"
          hint={HINTS[support]}
          checked={on}
          disabled={busy || support !== "yes"}
          onChange={(next) => void turn(next)}
        />
        {on && (
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => void test()}>
            Send a test notification
          </Button>
        )}
        {problem && <Alert>{problem}</Alert>}
        {others.length > 0 && (
          <p className="border-t border-border pt-4 text-sm text-text-muted">
            Also on: {others.map(({ device }) => device).join(", ")}. To stop one, sign it out under{" "}
            <Link to="/settings/account" className="text-obsidian-300 hover:underline">
              Account
            </Link>
            .
          </p>
        )}
      </div>
    </SettingsSection>
  );
}
