import {
  SETTING_KINDS,
  type NotificationChangesInput,
  type NotificationSettings,
  type SettingKind,
} from "@devidian/shared";
import { ChannelToggles } from "../../../components/ui/ChannelToggles.js";

interface ChannelSettingsProps {
  settings: NotificationSettings;
  mail: boolean;
  onChange: (changes: NotificationChangesInput) => void;
}

const LABELS: Record<SettingKind, [string, string]> = {
  assigned: ["Assigned to you", "Someone gives you a task"],
  mentioned: ["Mentions", "Someone names you in a comment, description or note"],
  commented: ["Comments", "On tasks you follow, your notes and notes you commented on"],
  attached: ["Files added", "On tasks you follow"],
  added: ["Added to a task", "Someone wants you to follow along"],
  due: ["Due date changed", "On tasks you follow"],
  completed: ["Task completed", "A task you follow is done"],
  unblocked: ["Ready to start", "Nothing blocks your task anymore"],
  field: ["Field changed", "For fields that notify collaborators"],
  shared: ["Shared with you", "Someone shares a note, folder or vault"],
  today: ["Your tasks for today", "One list every morning, with what is overdue"],
  meeting: ["Meetings", "You are invited, or one changes or is called off"],
  chat: ["Chat", "Someone writes to you, or replies in a thread you are in"],
  decision: ["Decisions", "Your project asks for your vote, or made a decision"],
  sprint: ["Sprint ends", "A week and a day before, for your projects"],
};

export function ChannelSettings({ settings, mail, onChange }: ChannelSettingsProps) {
  return (
    <ul className="divide-y divide-border">
      {SETTING_KINDS.map((kind) => {
        const [label, hint] = LABELS[kind];
        return (
          <li key={kind} className="flex items-center gap-4 py-2.5 first:pt-0 last:pb-0">
            <div className="min-w-0 flex-1 text-sm">
              <p>{label}</p>
              <p className="text-text-muted">{hint}</p>
            </div>
            <ChannelToggles
              label={label}
              channels={settings.channels[kind]}
              mail={mail && settings.email}
              onChange={(channels) => {
                onChange({ channels: { [kind]: channels } });
              }}
            />
          </li>
        );
      })}
    </ul>
  );
}
