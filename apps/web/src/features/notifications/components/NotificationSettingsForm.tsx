import type { NotificationSettingsPage } from "@devidian/shared";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { ReminderMoments } from "../../../components/ui/ReminderMoments.js";
import { TimeSelect } from "../../../components/ui/TimeSelect.js";
import type { SettingsScope } from "../notification-settings.api.js";
import { useNotificationSettings } from "../use-notification-settings.js";
import { ChannelSettings } from "./ChannelSettings.js";
import { QuietSettings } from "./QuietSettings.js";
import { SettingsSection } from "./SettingsSection.js";
import { SwitchRow } from "./SwitchRow.js";

interface NotificationSettingsFormProps {
  scope: SettingsScope;
  initial: NotificationSettingsPage;
}

const RESET: Record<SettingsScope, string> = {
  own: "Use the workspace settings",
  workspace: "Back to the standard settings",
};

function mailHint(mail: boolean) {
  if (mail) {
    return "Comments and other updates come together in one email.";
  }
  return "This server can't send email yet. An admin can set up a mail server.";
}

export function NotificationSettingsForm({ scope, initial }: NotificationSettingsFormProps) {
  const { page, failed, change, reset } = useNotificationSettings(scope, initial);
  const { settings, mail, changed } = page;

  return (
    <div className="space-y-10">
      {failed && (
        <div className="mx-6 max-w-2xl md:mx-10">
          <Alert>Could not save your notification settings. Try again.</Alert>
        </div>
      )}
      <SettingsSection
        title="What you hear about"
        description="In your inbox, by email, as a push notification on your devices, or not at all."
      >
        <div className="mb-3 border-b border-border pb-4">
          <SwitchRow
            label="Notifications by email"
            hint={mailHint(mail)}
            checked={mail && settings.email}
            disabled={!mail}
            onChange={(email) => void change({ email })}
          />
        </div>
        <ChannelSettings
          settings={settings}
          mail={mail}
          onChange={(changes) => void change(changes)}
        />
      </SettingsSection>
      <SettingsSection
        title="Reminders"
        description="For open tasks that are assigned to you. The bell next to a due date changes them for one task."
      >
        <ReminderMoments
          moments={settings.reminders}
          mail={mail && settings.email}
          onChange={(reminders) => void change({ reminders })}
        />
        <div className="mt-4 flex items-center gap-3 border-t border-border pt-4 text-sm">
          <span className="flex-1">Time of day for reminders</span>
          <TimeSelect
            label="Time of day for reminders"
            value={settings.reminderTime}
            onChange={(reminderTime) => void change({ reminderTime })}
          />
        </div>
      </SettingsSection>
      <SettingsSection
        title="Do not disturb"
        description="Emails and push notifications wait until it is over and then come in one. Your inbox keeps filling up quietly."
      >
        <QuietSettings quiet={settings.quiet} onChange={(quiet) => void change({ quiet })} />
      </SettingsSection>
      <div className="mx-6 md:mx-10">
        <Button variant="secondary" disabled={!changed} onClick={() => void reset()}>
          {RESET[scope]}
        </Button>
      </div>
    </div>
  );
}
